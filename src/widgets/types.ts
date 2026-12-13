export interface WidgetProps {
  id: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>
  width: number
  height: number
  update: (patch: Record<string, unknown>, history?: boolean) => void
  preview?: boolean
}
