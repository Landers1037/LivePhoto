/**
 * 粒子形状类型
 */
export type ParticleShape = 'circle' | 'square' | 'triangle'

/**
 * 粒子配置（公共配置接口）
 */
export interface ParticleConfig {
  /** 粒子密度（越大越密，转换为采样步长） */
  density: number
  /** 粒子大小（缩放比例） */
  size: number
  /** 发光是否启用 */
  glowEnabled: boolean
  /** 发光强度（外发光强度） */
  glowStrength: number
  /** 抖动幅度（噪声位移幅度） */
  jitterAmplitude: number
  /** 粒子形状 */
  shape: ParticleShape
  /** 背景颜色 */
  backgroundColor: string
  /** 是否显示网格 */
  showGrid: boolean
}

/**
 * 单个粒子数据（绘制与更新所需的最小结构）
 */
export interface ParticleData {
  /** 初始位置X（图片栅格中心） */
  homeX: number
  /** 初始位置Y（图片栅格中心） */
  homeY: number
  /** 当前X坐标 */
  x: number
  /** 当前Y坐标 */
  y: number
  /** 颜色（ARGB/十六进制） */
  color: number
  /** 缩放 */
  scale: number
}

