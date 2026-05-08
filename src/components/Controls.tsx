import { Button, Slider, Switch, Select, SelectItem, Modal, ModalContent, ModalHeader, ModalBody, useDisclosure } from '@nextui-org/react'
import type { ParticleConfig, ParticleShape } from '../types'

/**
 * 设置面板属性
 */
export interface ControlsProps {
  /** 当前配置 */
  cfg: ParticleConfig
  /** 更新配置 */
  onChange: (next: Partial<ParticleConfig>) => void
  /** 清除图片 */
  onClear?: () => void
  /** 保存当前设置与图片 */
  onSave?: () => void
}

/**
 * 右下角设置面板
 */
export function Controls({ cfg, onChange, onClear, onSave }: ControlsProps) {
  const { isOpen, onOpen, onOpenChange } = useDisclosure()
  return (
    <div className="absolute bottom-4 right-4">
      <Button color="primary" radius="full" onPress={onOpen}>
        设置
      </Button>
      <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
        <ModalContent>
          {(close) => (
            <>
              <ModalHeader>画面设置</ModalHeader>
              <ModalBody className="gap-4">
                <div>
                  密度
                  <Slider
                    minValue={1}
                    maxValue={9}
                    value={cfg.density}
                    onChange={(v) => onChange({ density: Number(v) })}
                  />
                </div>
                <div>
                  大小
                  <Slider
                    minValue={0.5}
                    maxValue={3}
                    step={0.1}
                    value={cfg.size}
                    onChange={(v) => onChange({ size: Number(v) })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span>发光</span>
                  <Switch isSelected={cfg.glowEnabled} onValueChange={(v) => onChange({ glowEnabled: v })} />
                </div>
                <div>
                  发光强度
                  <Slider
                    minValue={0}
                    maxValue={6}
                    step={0.5}
                    value={cfg.glowStrength}
                    onChange={(v) => onChange({ glowStrength: Number(v) })}
                  />
                </div>
                <div>
                  抖动幅度
                  <Slider
                    minValue={0}
                    maxValue={10}
                    step={0.5}
                    value={cfg.jitterAmplitude}
                    onChange={(v) => onChange({ jitterAmplitude: Number(v) })}
                  />
                </div>
                <div>
                  形状
                  <Select
                    selectedKeys={[cfg.shape]}
                    onChange={(e) => onChange({ shape: e.target.value as ParticleShape })}
                  >
                    <SelectItem key="circle">圆</SelectItem>
                    <SelectItem key="square">方</SelectItem>
                    <SelectItem key="triangle">三角</SelectItem>
                  </Select>
                </div>
                <div className="flex items-center justify-between">
                   <span>背景颜色</span>
                   <input 
                     type="color" 
                     value={cfg.backgroundColor || '#000000'} 
                     onChange={(e) => onChange({ backgroundColor: e.target.value })}
                     className="h-8 w-16 cursor-pointer border-none bg-transparent p-0"
                   />
                </div>
                <div className="flex items-center justify-between">
                  <span>显示网格</span>
                  <Switch isSelected={cfg.showGrid || false} onValueChange={(v) => onChange({ showGrid: v })} />
                </div>
                <div className="flex gap-3">
                  <Button onPress={() => window.dispatchEvent(new CustomEvent('upload-image'))} color="secondary">
                    上传图片
                  </Button>
                  <Button color="primary" variant="solid" onPress={() => {
                    if (onSave) onSave()
                    else window.dispatchEvent(new CustomEvent('save-image'))
                  }}>保存</Button>
                  <Button color="danger" variant="flat" onPress={() => {
                    if (onClear) onClear()
                    else window.dispatchEvent(new CustomEvent('clear-image'))
                  }}>清除图片</Button>
                  <Button variant="flat" onPress={close}>关闭</Button>
                </div>
              </ModalBody>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  )
}
