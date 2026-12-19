export function getErrorMessage(err: unknown, fallback: string): string {
  if (typeof err === 'object' && err !== null && 'response' in err) {
    const data = (err as { response?: { data?: { message?: unknown } } }).response?.data
    const msg = data?.message
    if (Array.isArray(msg)) {
      return msg.join(', ')
    }
    if (typeof msg === 'string' && msg) {
      return msg
    }
  }
  if (err instanceof Error && err.message) {
    return err.message
  }
  return fallback
}