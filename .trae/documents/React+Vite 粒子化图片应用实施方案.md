## 项目目标
- 构建一个基于 React+Vite（pnpm）的网页应用，上传任意图片并将其像素按颜色灰度转为由对应颜色粒子组成的图。
- 使用 NextUI 作为 UI 框架，右下角悬浮设置按钮，画面自适应平铺全屏。
- 提供可调参数：粒子密度、大小、发光、抖动（抖动/噪声）、形状（默认圆）。
- 鼠标划过粒子时表现为打散后自动恢复的动效。
- 优先采用成熟三方库实现复杂效果，避免从零编写底层动画与滤镜逻辑。

## 技术选型
- 渲染层：`@pixi/react`（React 版 PixiJS），便于在 React 中声明式使用高性能 Canvas/WebGL 渲染 [Pixi React 文档](https://pixijs.io/pixi-react/)。
- 粒子容器：`@pixi/particle-container`（PixiJS 高性能粒子容器）用于高粒子数量的批量渲染 [ParticleContainer 文档](https://api.pixijs.io/@pixi/particle-container/PIXI/ParticleContainer.html)。
- 发光滤镜：`@pixi/filter-glow` 提供可调发光效果 [GlowFilter 文档1](https://pixijs.io/filters/docs/GlowFilter.html) [GlowFilter 文档2](https://www.npmjs.com/package/@pixi/filter-glow)。
- 抖动/噪声：`simplex-noise` 用时间驱动的噪声生成平滑的抖动位移。
- 动效插值：使用 Pixi 的 ticker 帧循环配合自定义缓动，避免对成千上万对象使用重型 Tween 库（如 GSAP）导致开销过大；如后续需要补充单体控件动效可增配 GSAP。
- UI 框架：`@nextui-org/react`（NextUI v2）。

## 依赖列表
- 运行时：`react`, `react-dom`, `vite`, `@pixi/react`, `pixi.js`, `@pixi/particle-container`, `@pixi/filter-glow`, `simplex-noise`, `@nextui-org/react`。
- 类型支持：TypeScript（Vite 模板）。

## 结构设计
- `src/App.tsx`：顶层布局，Stage 全屏，右下角设置按钮，设置面板（NextUI Drawer/Modal）。
- `src/components/ParticleStage.tsx`：舞台与粒子容器，图片上传与解析、粒子生成与更新循环。
- `src/components/Controls.tsx`：参数控制（密度、大小、发光强度、抖动幅度、形状、上传）。
- `src/utils/imageSampling.ts`：图片采样，将上传图片在隐藏 Canvas 中按密度抽样为粒子数据（位置、颜色）。
- `src/types.ts`：配置与粒子数据的公共类型定义（中文注释）。

## 核心实现
- 全屏渲染：`<Stage options={{ resizeTo: window, backgroundAlpha: 0 }} />`，内部使用 `ParticleContainer` 承载 Sprite 粒子，画面随窗口尺寸变化保持铺满。
- 图片采样：
  - 上传后以等比缩放绘制到隐藏 Canvas，计算居中偏移与缩放系数。
  - 按“密度”转换为网格步长（如步长越小粒子越密），每个网格采样中心像素颜色。
  - 为每个像素生成一个白色基础纹理的 Sprite，并用 `tint` 着色为采样颜色（圆形为默认纹理，方形/三角形通过 Graphics 生成一次纹理并复用）。
- 粒子属性：保存 `homeX/homeY` 原位，`x/y` 当前位移，`size`（缩放），`tint`（颜色）。
- 发光效果：在粒子容器或单个 Sprite 上应用 `GlowFilter`，支持开关与强度参数 [GlowFilter 文档](https://pixijs.io/filters/docs/GlowFilter.html)。
- 抖动效果：通过 `simplex-noise` 以时间为输入生成平滑随机位移 `dx/dy`，抖动幅度可控；与鼠标打散动效叠加时做权重融合避免突变。

## 交互与动效
- 鼠标打散与恢复：
  - 监听舞台指针事件，计算指针位置与每个粒子的距离；在设定半径内施加径向外推力（根据距离衰减）。
  - 使用物理型回弹（弹簧）或指数缓动，使粒子逐步回到 `homeX/homeY`；在恢复阶段禁用外力或减弱权重。
  - 效果与抖动融合：`current = home + jitter * (1 - recoverWeight) + scatterOffset * scatterWeight`。
- 形状选择：预生成 `circle`/`square`/`triangle` 三种纹理，切换形状时重新构建粒子或仅替换纹理引用（优先替换，若大小变化需重算缩放）。

## UI 与布局
- 右下角固定悬浮：NextUI `Button` + `isIconOnly`，点击打开 `Drawer/Modal` 设置面板。
- 设置项：
  - `密度`（范围滑条）：影响采样步长与最大粒子数。
  - `大小`（范围滑条）：影响 Sprite 缩放。
  - `发光`（开关 + 强度滑条）：控制 GlowFilter 参数（内外发光强度与颜色）。
  - `抖动幅度`（范围滑条）。
  - `形状选择`：`圆 / 方 / 三角`（默认圆）。
  - `上传图片`：文件选择。
- 参数变更后：
  - 影响采样（如密度、形状、大小）时重新生成粒子。
  - 仅视觉参数（发光、抖动幅度）实时更新，无需重建。

## 性能策略
- 粒子上限：根据窗口与密度计算估算数量，设置上限（如 50k）；超过上限自动提高步长减少采样点。
- 使用 `ParticleContainer` 批渲染，启用需要的属性（`position`, `scale`, `alpha`, `tint`）。
- 纹理复用：每种形状仅生成一次白色纹理，所有粒子共享，降低显存占用与上传开销。
- 计算分摊：图片采样与粒子数据构建在一次性任务中完成；运行时只做轻量位移更新。

## 开发步骤
- 使用 Vite React + TS 模板初始化项目（pnpm）。
- 安装依赖：`@pixi/react`, `pixi.js`, `@pixi/particle-container`, `@pixi/filter-glow`, `simplex-noise`, `@nextui-org/react`。
- 搭建 Stage 与全屏布局，集成 NextUI 悬浮设置面板。
- 实现图片上传与隐藏 Canvas 采样；编写粒子生成逻辑。
- 接入发光滤镜与抖动噪声；实现鼠标打散/恢复交互与缓动。
- 参数联动与性能保护（上限、步长自适应）。
- 完成中文注释（公共函数与结构体字段）。

## 验证与测试
- 本地运行开发服务器，上传多张图片测试颜色还原与密度/大小变化的表现。
- 压力测试不同密度与窗口尺寸，确保 60FPS 目标；调整默认上限与步长策略。
- 交互测试鼠标划过各区域，验证打散范围、恢复速度与抖动融合的平滑度。

## 交付物结构（预期）
- `src/App.tsx`
- `src/components/ParticleStage.tsx`
- `src/components/Controls.tsx`
- `src/utils/imageSampling.ts`
- `src/types.ts`

## 后续扩展
- 增加更多形状（星形、心形）、多层粒子以及基于亮度的大小映射。
- 支持保存当前粒子图为图片或视频帧序列。
- 采用 Web Worker 将图片采样与初始粒子数据构建从主线程剥离，提升大图初始化体验。
