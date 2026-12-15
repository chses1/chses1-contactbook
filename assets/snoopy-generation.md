# 史努比慢生活素材

## 人物比例與萊納斯招手修正

查理布朗、露西與萊納斯的顯示尺寸調整為原本的兩倍，移動邊界以放大後的尺寸重新計算。

`assets/characters/linus-wave-v3.png` 為內建 imagegen 製作的透明招手姿勢，僅有兩隻手：一手招呼、一手抱毯子。它替代舊圖集第四列第二欄的錯誤姿勢；該舊格不再用於畫面。新圖未載入時使用正常的雙手站姿。

修正提示詞：

Create one single transparent-background cartoon game sprite of Linus van Pelt from Peanuts, matching the character in the bottom row of the reference image. He has fine short black hair, a red shirt with thin black horizontal stripes, black shorts and white shoes. He smiles and greets the viewer. He has exactly two arms: one hand holds his small blue blanket against his chest, and his other hand is raised to wave. Both arms are fully visible and clearly connected to his shoulders. His feet are together and planted flat. Clean black outlines and gentle rounded cartoon shading matching the reference. Full body centered with generous transparent padding. Just this one character and pose, no other figures, no text or scenery, truly transparent background.

## 五角色走路圖集提示詞（內建 imagegen）

Create a friendly Peanuts cartoon game sprite sheet on a transparent background. Landscape image, 6 columns by 4 rows, 24 separate full-body figures, equal cells with generous clear padding. No text or scenery. Row 1 Snoopy in his red collar; row 2 Charlie Brown in yellow zigzag shirt and black shorts; row 3 Lucy in blue dress; row 4 Linus in red striped shirt, black shorts, carrying a small blue blanket. All are cheerful and fully clothed as usual, with clean black outlines and gentle rounded shading. In each row show six consistent animation poses at equal size: standing, waving, walking with left foot forward, a passing step, walking with right foot forward, the opposite passing step. Walking poses face right, clearly alternate the two feet, keep head and torso steady, and keep feet at a common baseline. Keep every figure fully within its cell. No bird. Truly transparent background.

使用內建 imagegen 生成，角色為 Peanuts 的 Snoopy（史努比）、Woodstock（糊塗塌客）、Charlie Brown（查理布朗）、Lucy（露西）與 Linus（萊納斯）。這些是本專案生成的插畫，並非官方素材。

- 背景：`assets/scenes/snoopy.jpg`，由生成 PNG 轉為 JPEG。
- 小鳥透明圖集：`assets/characters/snoopy.png`，僅使用一個糊塗塌客角色。
- 地面角色透明圖集：`assets/characters/snoopy-friends-v2.png`（1536 × 1024），六欄四列，依序為史努比、查理布朗、露西與萊納斯。
- 新圖集六欄分別為站立、招呼、左腳向前、經過步、右腳向前、反向經過步。每格另以透明度邊界量測頭部與腳底錨點，保持角色大小與落地位置一致。
- 步態依實際移動距離循環四個姿勢；下肢另分左右側交替前後擺動與抬腳，軀幹保持穩定，腳下加接地陰影。停留及招呼時停止走路，不會原地滑步。
- 動態沿用既有 Canvas 引擎、減少動態效果設定、分頁隱藏暫停與抄寫暫停；背景加入每五分鐘隨機換景。

## 背景生成提示詞

Use case: illustration-story. Asset type: wide 16:9 background illustration for an elementary-school classroom dashboard Snoopy animated theme. Scene: peaceful Peanuts neighborhood meadow with Snoopy's iconic red doghouse near far lower left, a leafy tree at far right, soft grassy rolling hills and fluffy clouds in a pale blue sky. Style: polished softly dimensional storybook illustration with clean black outlines and gentle pastel materials, recognizable Peanuts visual charm. Keep central 70 percent calm and open for reading panels. No characters or animals in this background: Snoopy and Woodstock will be separate animated sprites. No text, logo, watermark, interface. Landscape full bleed.

## 透明圖集生成提示詞

Use case: illustration-story. Asset type: transparent PNG sprite atlas for Snoopy classroom animated theme. Exactly FOUR equal columns and FOUR equal rows, sixteen separated cells, square image 2048x2048. Every character fully inside its cell with generous transparent margins, no cell borders, no text, no scenery, no shadows outside characters. Softly dimensional polished cartoon rendering, recognizable original Peanuts characters with black outlines, white Snoopy with black floppy ears and black oval nose, yellow Woodstock with spiky feathers. Row1 Snoopy standing facing RIGHT: column1 happy neutral eyes open, column2 same pose eyes closed blinking, column3 front-facing waving paw at viewer, column4 joyful walking step. Row2 Woodstock facing RIGHT: col1 standing eyes open, col2 same eyes closed, col3 front facing waving wing, col4 wings raised flying. Row3 Snoopy seated: col1 relaxed eyes open, col2 eyes closed, col3 front waving, col4 happy dancing. Row4 Woodstock: col1 neutral, col2 blinking, col3 greeting front, col4 flying. Consistent character proportions and scale within each row. Truly transparent background including between cells. No doghouse or props.
