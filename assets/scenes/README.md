# 場景素材

五張背景為這個聯絡簿專案新製作的原創生成插畫；沒有使用參考網站的圖片。透過內建影像生成製作，再編碼為 JPEG 供網頁載入。完整原始圖保留在專案的 `generated_images/`，網站只引用以下五張較小的檔案：

| 主題 | 網站檔案 | 動態圖層 |
| --- | --- | --- |
| 童話花園 | `assets/scenes/nature.jpg` | 陽光、立體蝴蝶與飄落花瓣 |
| 廣闊海洋 | `assets/scenes/ocean.jpg` | 光束、魚群、氣泡、水底波光 |
| 雲霧森林 | `assets/scenes/forest.jpg` | 分層漂霧、林間光束、光點、蝴蝶 |
| 流動潮汐 | `assets/scenes/tides.jpg` | 潮線、泡沫、海面反光 |
| 耶誕慢時光 | `assets/scenes/christmas.jpg` | 飄雪、四隻立體風格卡皮巴拉的眨眼、招呼、翻滾與打盹 |

插畫是靜態底圖；網頁另外疊加 Canvas 特效與緩慢鏡頭移動。切換分頁或進入抄寫模式時，動態會暫停，並遵循裝置的減少動態效果設定。這種做法呈現的是具有景深的分層視覺，並非即時 3D 場景。

動物改由 `scene-animals.js` 使用 `assets/characters/` 的原創透明立體風格圖集呈現，與靜態插畫分開；不同姿勢搭配眨眼、招呼、點頭、翻滾、飛行與追逐。詳細素材與提示詞見 `assets/characters/README.md`。動畫預設啟用，沒有動物音效。

## 圖像提示詞

### 童話花園

Use case: stylized-concept. Asset type: wide 16:9 background illustration for a primary-school classroom dashboard, NOT a UI mockup. A beautiful sunny storybook garden meadow, premium polished stylized 3D animation-film environment with tactile softly rounded forms, rich gentle detail and strong spatial depth. Flowering fruit-tree branches frame the far upper left and right edges, a few foreground daisies and pink wildflowers along the lower corners, layers of velvety green rolling hills in the distance, soft fluffy clouds and warm golden sunlight. One charming small white rabbit peeks from flowers at the far lower left, a tiny gentle orange fox sits among leaves at the far lower right, two little colorful butterflies near side flowers, a small ladybug on a foreground leaf. Peaceful joyful magical garden appropriate for first-grade children. Refined pastel spring colors, soft shadows, leaf translucency, delicate material textures, believable light bounce, a hint of atmospheric haze in the far hills. Keep the central 70 percent as open quiet meadow with no large subjects because translucent reading panels will overlay it. Foreground flowers sharp, midground softer, background hazier to create depth. Landscape panoramic full bleed. No buildings, no text, letters, numbers, logo, watermark, borders or interface elements.

### 廣闊海洋

Use case: stylized-concept. Asset type: wide 16:9 background illustration for a primary-school classroom dashboard, NOT a UI mockup. Create a beautiful expansive underwater ocean world with a strong sense of depth, premium polished stylized 3D animation-film environment, soft dimensional rounded coral and sea plants framing the bottom corners, translucent turquoise water receding into deep blue in the distance, small distant fish, tiny suspended particles, caustic sunlight shafts from the upper right, soft shadows and volumetric light. Cheerful, peaceful, magical, child friendly, refined colors and fine material detail. The central 70 percent should have calm open water and no large foreground subjects because translucent reading panels will overlay it. Landscape panoramic composition with clearly separated foreground, middle distance and background. No text, letters, numbers, logo, watermark, borders, interface elements. Opaque full-bleed landscape image, high quality.

### 雲霧森林

Use case: stylized-concept. Asset type: wide 16:9 background illustration for a primary-school classroom dashboard, NOT a UI mockup. A magnificent cloud-mist forest with strong spatial depth, premium polished stylized 3D animation-film environment. Layered towering soft rounded trees on both edges, sage and emerald foliage, distant forest silhouettes fading into blue-green mist, a little winding path disappearing in the middle distance, mossy stones, charming small mushrooms and delicate ferns at the bottom corners, one tiny gentle deer at a far lower side. Golden sunbeams piercing the high canopy and luminous airy fog. Peaceful and magical, subtly child friendly, refined texture and soft natural shadows. Central 70 percent mostly calm hazy forest and a soft clearing, no large objects in center because translucent reading panels overlay it. Distinct foreground, midground and background. Landscape panoramic, no text, letters, numbers, logo, watermark, borders or interface.

### 流動潮汐

Use case: stylized-concept. Asset type: wide 16:9 background illustration for a primary-school classroom dashboard, NOT a UI mockup. A vast gentle tidal shoreline viewed at a slightly elevated oblique angle, premium polished stylized 3D animation-film environment, clear translucent seafoam turquoise water occupying upper and left two thirds, smooth warm ivory sand lower right, a softly curving diagonal waterline with delicate lace foam, small smooth shells and two tiny starfish near the lower corners, sunlit shallow sand ripples visible under transparent water. Distant soft blue headland near the horizon with airy clouds. Beautiful depth, reflections, realistic soft materials in a whimsical peaceful child-friendly aesthetic. Central 70 percent low contrast with spacious water and sand, no large subjects because translucent reading panels overlay it. Landscape panoramic full bleed, no text, letters, numbers, logo, watermark, borders or UI.


### 耶誕慢時光

Use case: illustration-story. Asset type: full-screen illustrated Christmas background for an elementary school classroom dashboard, landscape 16:9. Create a beautiful dimensional storybook winter garden: softly snow-covered rolling ground, cozy wooden cabin with glowing amber windows in distant upper right, decorated evergreen Christmas tree on left, garland fairy lights framing top edge, few wrapped presents at edges, velvety snowy pine forest receding into mist, late afternoon pastel peach and blue light. Painterly 3D storybook quality, rich atmospheric perspective, soft tactile textures, charming and peaceful, gentle warm Christmas feeling. The central and lower-middle areas are open snow and softly shaded pale ground, suitable for adding animated capybaras later. No animals, no people, no text or lettering, no logo, no watermark. Avoid harsh contrast or busy center. High-quality wide illustration.
