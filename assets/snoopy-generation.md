# 史努比慢生活素材

使用內建 imagegen 生成，角色為 Peanuts 的 Snoopy（史努比）與 Woodstock（糊塗塌客）。這些是本專案生成的插畫，並非官方素材。

- 背景：`assets/scenes/snoopy.jpg`，由生成 PNG 轉為 JPEG。
- 透明角色圖集：`assets/characters/snoopy.png`，保留透明通道。
- 圖集四欄分別為一般、眨眼、招呼與動作；四列為站立史努比、糊塗塌客、坐姿史努比、糊塗塌客。實際列高略有不同，`scene-animals.js` 依列界線取樣並保留比例，避免切到角色。
- 動態沿用既有 Canvas 引擎、減少動態效果設定、分頁隱藏暫停與抄寫暫停；背景加入每五分鐘隨機換景。

## 背景生成提示詞

Use case: illustration-story. Asset type: wide 16:9 background illustration for an elementary-school classroom dashboard Snoopy animated theme. Scene: peaceful Peanuts neighborhood meadow with Snoopy's iconic red doghouse near far lower left, a leafy tree at far right, soft grassy rolling hills and fluffy clouds in a pale blue sky. Style: polished softly dimensional storybook illustration with clean black outlines and gentle pastel materials, recognizable Peanuts visual charm. Keep central 70 percent calm and open for reading panels. No characters or animals in this background: Snoopy and Woodstock will be separate animated sprites. No text, logo, watermark, interface. Landscape full bleed.

## 透明圖集生成提示詞

Use case: illustration-story. Asset type: transparent PNG sprite atlas for Snoopy classroom animated theme. Exactly FOUR equal columns and FOUR equal rows, sixteen separated cells, square image 2048x2048. Every character fully inside its cell with generous transparent margins, no cell borders, no text, no scenery, no shadows outside characters. Softly dimensional polished cartoon rendering, recognizable original Peanuts characters with black outlines, white Snoopy with black floppy ears and black oval nose, yellow Woodstock with spiky feathers. Row1 Snoopy standing facing RIGHT: column1 happy neutral eyes open, column2 same pose eyes closed blinking, column3 front-facing waving paw at viewer, column4 joyful walking step. Row2 Woodstock facing RIGHT: col1 standing eyes open, col2 same eyes closed, col3 front facing waving wing, col4 wings raised flying. Row3 Snoopy seated: col1 relaxed eyes open, col2 eyes closed, col3 front waving, col4 happy dancing. Row4 Woodstock: col1 neutral, col2 blinking, col3 greeting front, col4 flying. Consistent character proportions and scale within each row. Truly transparent background including between cells. No doghouse or props.
