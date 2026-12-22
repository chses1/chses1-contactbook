// Make the late-arrival GIF from the generated three-pose transparent atlas.
// Run from the project root: swiftc -O tools/make-attendance-comfort.swift -o /tmp/make-attendance-comfort && /tmp/make-attendance-comfort
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

let dir = URL(fileURLWithPath: "assets/characters", isDirectory: true)
let source = CGImageSourceCreateWithURL(dir.appendingPathComponent("maruko-comfort-keyframes.png") as CFURL, nil)!
let atlas = CGImageSourceCreateImageAtIndex(source, 0, nil)!
let width = 420, height = 260, fps = 25, frames = 80
let bytesPerRow = width * 4
let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!
let bitmapInfo = CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.byteOrder32Big.rawValue
func context() -> CGContext {
    CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: bytesPerRow, space: colorSpace, bitmapInfo: bitmapInfo)!
}
let sx = CGFloat(atlas.width) / 2172
let sy = CGFloat(atlas.height) / 724
let poses: [[UInt8]] = (0..<3).map { i in
    let rect = CGRect(x: CGFloat(i*724+65)*sx, y: 115*sy, width: 585*sx, height: 570*sy).integral
    let crop = atlas.cropping(to: rect)!
    let c = context()
    c.clear(CGRect(x: 0, y: 0, width: width, height: height))
    c.interpolationQuality = .high
    c.draw(crop, in: CGRect(x: 92, y: 14, width: 236, height: 230))
    return Array(UnsafeBufferPointer(start: c.data!.assumingMemoryBound(to: UInt8.self), count: bytesPerRow*height))
}
// Smooth local deformations keep feet anchored and make the shoulder pats,
// sobs and nods continuous between the actual illustrated key poses.
func gaussian(_ x: Double, _ y: Double, _ cx: Double, _ cy: Double, _ rx: Double, _ ry: Double) -> Double {
    exp(-0.5 * (pow((x-cx)/rx,2) + pow((y-cy)/ry,2)))
}
struct Weight { let sob: Double; let pat: Double; let nod: Double }
let weights: [Weight] = (0..<width*height).map { i in
    let x = Double(i % width), y = Double(i / width)
    return Weight(sob: gaussian(x,y,158,91,35,40),
                  pat: gaussian(x,y,195,128,22,12),
                  nod: gaussian(x,y,249,82,35,42))
}
@inline(__always) func pixel(_ source: [UInt8], _ x: Double, _ y: Double, _ ch: Int) -> UInt8 {
    if x < 0 || x >= Double(width-1) || y < 0 || y >= Double(height-1) { return 0 }
    let ix = Int(x), iy = Int(y), fx = x-Double(ix), fy = y-Double(iy)
    let index = (iy*width+ix)*4+ch
    let a = Double(source[index])*(1-fx)+Double(source[index+4])*fx
    let b = Double(source[index+bytesPerRow])*(1-fx)+Double(source[index+bytesPerRow+4])*fx
    return UInt8(max(0,min(255,Int((a*(1-fy)+b*fy).rounded()))))
}
func tear(_ c: CGContext, x: CGFloat, y: CGFloat, size: CGFloat, opacity: CGFloat) {
    c.saveGState()
    c.setAlpha(opacity)
    c.translateBy(x: x, y: CGFloat(height)-y)
    c.beginPath()
    c.move(to: CGPoint(x:0,y:size*1.2))
    c.addQuadCurve(to: CGPoint(x:size*0.65,y:-size*0.12), control: CGPoint(x:size*0.75,y:size*0.2))
    c.addQuadCurve(to: CGPoint(x:0,y:-size*0.65), control: CGPoint(x:size*0.65,y:-size*0.65))
    c.addQuadCurve(to: CGPoint(x:-size*0.65,y:-size*0.12), control: CGPoint(x:-size*0.65,y:-size*0.65))
    c.addQuadCurve(to: CGPoint(x:0,y:size*1.2), control: CGPoint(x:-size*0.75,y:size*0.2))
    c.closePath()
    c.setFillColor(red:0.52,green:0.80,blue:0.95,alpha:0.95)
    c.setStrokeColor(red:0.25,green:0.57,blue:0.79,alpha:0.92)
    c.setLineWidth(0.65)
    c.drawPath(using:.fillStroke)
    c.restoreGState()
}
func makeFrame(_ i: Int) -> CGImage {
    let t = Double(i)/Double(fps)
    let pose = t < 1.06 ? 0 : t < 2.0 ? 1 : 2
    let intensity = pose == 0 ? 1.0 : pose == 1 ? 0.68 : 0.18
    let sob = sin(t*2.0*Double.pi*2.4)*intensity
    let pat = sin(t*2.0*Double.pi*1.65)
    let nod = sin(t*2.0*Double.pi*1.1+0.4)
    let c = context()
    let dst = c.data!.assumingMemoryBound(to: UInt8.self)
    let src = poses[pose]
    for py in 0..<height {
        for px in 0..<width {
            let pos = py*width+px
            let w = weights[pos]
            let x = Double(px) - 0.7*sob*w.sob + 0.7*pat*w.pat - 0.55*nod*w.nod
            let y = Double(py) - 1.9*sob*w.sob - 2.4*pat*w.pat - 1.4*nod*w.nod
            for channel in 0..<4 { dst[pos*4+channel] = pixel(src,x,y,channel) }
        }
    }
    // Small translucent tear drops fall away from the cheeks, not a harsh warning symbol.
    if pose == 0 {
        let phase = t.truncatingRemainder(dividingBy:0.52)/0.52
        let a = CGFloat(sin(phase*Double.pi))
        tear(c,x:151+CGFloat(phase*2),y:110+CGFloat(phase*18),size:3.4,opacity:a*0.88)
        let phase2 = (t+0.22).truncatingRemainder(dividingBy:0.60)/0.60
        tear(c,x:193-CGFloat(phase2*2),y:112+CGFloat(phase2*16),size:3.0,opacity:CGFloat(sin(phase2*Double.pi))*0.8)
    }
    return c.makeImage()!
}
let url = dir.appendingPathComponent("maruko-comfort.gif")
let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.gif.identifier as CFString, frames, nil)!
CGImageDestinationSetProperties(dest, [kCGImagePropertyGIFDictionary:[kCGImagePropertyGIFLoopCount:0]] as CFDictionary)
for i in 0..<frames {
    CGImageDestinationAddImage(dest,makeFrame(i),[kCGImagePropertyGIFDictionary:[kCGImagePropertyGIFDelayTime:1.0/Double(fps),kCGImagePropertyGIFUnclampedDelayTime:1.0/Double(fps)]] as CFDictionary)
}
precondition(CGImageDestinationFinalize(dest))
let still = CGImageDestinationCreateWithURL(dir.appendingPathComponent("maruko-comfort-still.png") as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(still,makeFrame(9),nil)
precondition(CGImageDestinationFinalize(still))
print("GIF: \(frames) frames, \(fps) fps, \(width)×\(height)")
