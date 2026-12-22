// Compose a new high-five animation from the project's existing transparent sprites.
// Run from the project root: swift tools/make-attendance-highfive.swift
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

let dir = URL(fileURLWithPath: "assets/characters", isDirectory: true)
let source = CGImageSourceCreateWithURL(dir.appendingPathComponent("snoopy.png") as CFURL, nil)!
let atlas = CGImageSourceCreateImageAtIndex(source, 0, nil)!
let scale = CGFloat(atlas.width) / 850
func crop(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat) -> CGImage {
    atlas.cropping(to: CGRect(x: x * scale, y: y * scale, width: w * scale, height: h * scale).integral)!
}
// Coordinates refer to a preview of the existing 1254 × 1254 image at 850 px.
let dogs = [crop(36, 15, 162, 217), crop(246, 15, 158, 217), crop(459, 10, 144, 222), crop(649, 15, 170, 218)]
let birds = [crop(39, 251, 136, 167), crop(252, 251, 132, 167), crop(472, 245, 116, 173), crop(678, 249, 126, 165)]
let width = 420, height = 260, fps = 25, frames = 55
let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!
func smooth(_ x: CGFloat) -> CGFloat { let a = min(1, max(0, x)); return a*a*(3-2*a) }
func mix(_ a: CGFloat, _ b: CGFloat, _ f: CGFloat) -> CGFloat { a + (b-a)*f }
func draw(_ c: CGContext, _ img: CGImage, x: CGFloat, y: CGFloat, h: CGFloat, flip: Bool = false, angle: CGFloat = 0, squash: CGFloat = 1) {
    let w = h * CGFloat(img.width) / CGFloat(img.height)
    c.saveGState()
    c.translateBy(x: x, y: y)
    c.rotate(by: angle)
    c.scaleBy(x: (flip ? -1 : 1) / sqrt(squash), y: squash)
    c.draw(img, in: CGRect(x: -w/2, y: 0, width: w, height: h))
    c.restoreGState()
}
func spark(_ c: CGContext, x: CGFloat, y: CGFloat, radius: CGFloat, alpha: CGFloat) {
    c.saveGState()
    c.setAlpha(alpha)
    c.setFillColor(red: 1, green: 0.76, blue: 0.17, alpha: 1)
    c.beginPath()
    for i in 0..<8 {
        let a = CGFloat(i) * .pi/4
        let r = i % 2 == 0 ? radius : radius * 0.28
        let p = CGPoint(x: x+cos(a)*r, y: y+sin(a)*r)
        if i == 0 { c.move(to: p) } else { c.addLine(to: p) }
    }
    c.closePath(); c.fillPath()
    c.restoreGState()
}
func frame(_ i: Int) -> CGImage {
    let t = CGFloat(i)/CGFloat(fps)
    let c = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8,
                      bytesPerRow: width*4, space: colorSpace,
                      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    c.setBlendMode(.normal); c.interpolationQuality = .high
    c.clear(CGRect(x: 0, y: 0, width: width, height: height))
    var dogPose = 0, birdPose = 0
    var dx: CGFloat = 131, dy: CGFloat = 16, bx: CGFloat = 294, by: CGFloat = 16
    var dr: CGFloat = 0, br: CGFloat = 0, ds: CGFloat = 1, bs: CGFloat = 1
    // Anticipation, approach, an actual paw/wing contact, rebound and joyful landing.
    if t < 0.28 {
        let p = smooth(t/0.28)
        ds = mix(1, 0.96, p); bs = mix(1, 0.90, p)
        dogPose = i == 3 || i == 4 ? 1 : 0
        birdPose = i == 3 || i == 4 ? 1 : 0
        dr = -p*0.04; br = p*0.06
    } else if t < 0.68 {
        let p = smooth((t-0.28)/0.4)
        dogPose = 2; birdPose = 2
        dx = mix(131, 153, p); dy = mix(16, 43, p)
        bx = mix(294, 251, p); by = mix(16, 102, p)
        ds = mix(0.96, 1, p); bs = mix(0.90, 1, p)
        dr = mix(-0.04, -0.025, p); br = mix(0.06, 0, p)
    } else if t < 0.96 {
        let p = smooth((t-0.68)/0.28)
        dogPose = 2; birdPose = 2
        dx = mix(153, 144, p); dy = mix(43, 32, p)
        bx = mix(251, 277, p); by = mix(102, 66, p)
        dr = -0.025 + 0.055*p; br = -0.12*p
    } else if t < 1.53 {
        let p = (t-0.96)/0.57
        dogPose = 3; birdPose = 3
        dx = mix(144, 126, smooth(p)); dy = mix(32, 16, smooth(p)) + sin(p * .pi)*23
        bx = mix(277, 294, smooth(p)); by = mix(66, 16, smooth(p)) + sin(p * .pi)*15
        dr = sin(p * .pi)*(-0.09); br = sin(p * .pi)*0.13
        ds = 1 + sin(p * .pi)*0.03; bs = 1 + sin(p * .pi)*0.06
    } else {
        let p = smooth((t-1.53)/0.63)
        dogPose = t < 1.81 ? 3 : 0; birdPose = t < 1.81 ? 3 : 0
        dx = mix(126,131,p); bx = 294
        ds = 1 - sin(p * .pi)*0.055; bs = 1 - sin(p * .pi)*0.08
    }
    draw(c, dogs[dogPose], x: dx, y: dy, h: 192, flip: dogPose == 2, angle: dr, squash: ds)
    draw(c, birds[birdPose], x: bx, y: by, h: 118, flip: true, angle: br, squash: bs)
    if t >= 0.52 && t < 1.02 {
        let p = (t-0.52)/0.50
        let alpha = sin(p * .pi)
        spark(c, x: 215, y: 141, radius: 6 + p*15, alpha: alpha)
        spark(c, x: 215 - p*28, y: 141 + p*30, radius: 4 + 5*p, alpha: alpha*0.9)
        spark(c, x: 215 + p*32, y: 141 + p*28, radius: 4 + 4*p, alpha: alpha*0.9)
    }
    if t >= 0.92 && t < 1.53 {
        let p = (t-0.92)/0.61; let a = sin(p * .pi)
        spark(c, x: 50-8*p, y: 187+12*p, radius: 11, alpha: a)
        spark(c, x: 361+9*p, y: 160+24*p, radius: 9, alpha: a)
    }
    return c.makeImage()!
}
let gifURL = dir.appendingPathComponent("snoopy-highfive.gif")
let dest = CGImageDestinationCreateWithURL(gifURL as CFURL, UTType.gif.identifier as CFString, frames, nil)!
CGImageDestinationSetProperties(dest, [kCGImagePropertyGIFDictionary: [kCGImagePropertyGIFLoopCount: 2]] as CFDictionary)
for i in 0..<frames {
    CGImageDestinationAddImage(dest, frame(i), [kCGImagePropertyGIFDictionary: [kCGImagePropertyGIFDelayTime: 1.0/Double(fps), kCGImagePropertyGIFUnclampedDelayTime: 1.0/Double(fps)]] as CFDictionary)
}
precondition(CGImageDestinationFinalize(dest))
let still = CGImageDestinationCreateWithURL(dir.appendingPathComponent("snoopy-highfive-still.png") as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(still, frame(17), nil)
precondition(CGImageDestinationFinalize(still))
print("GIF: \(frames) frames, \(fps) fps, \(width)×\(height)")
