import { ref } from 'vue'

const PRICE_BY_TYPE: Record<string, number> = {
  Струнный: 500,
  Клавишный: 1000,
  Духовой: 800,
  Ударный: 700,
}

const DEFAULT_PRICE = 600
const BENEFICIARY_STORAGE_KEY = 'music_school_beneficiaries'
const MONTHS_STORAGE_KEY = 'music_school_rental_months'

function loadMap<T>(key: string): Record<number, T> {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

const beneficiaryMap = ref<Record<number, boolean>>(loadMap<boolean>(BENEFICIARY_STORAGE_KEY))
const rentalMonthsMap = ref<Record<number, number>>(loadMap<number>(MONTHS_STORAGE_KEY))

export function isBeneficiaryUser(userId?: number | null): boolean {
  if (!userId) return false
  return Boolean(beneficiaryMap.value[userId])
}

export function setBeneficiaryUser(userId: number, value: boolean): void {
  const next = { ...beneficiaryMap.value, [userId]: value }
  if (!value) {
    delete next[userId]
  }
  beneficiaryMap.value = next
  try {
    localStorage.setItem(BENEFICIARY_STORAGE_KEY, JSON.stringify(next))
  } catch {

  }
}

export function getRentalMonths(rentalId?: number | null): number {
  if (!rentalId) return 1
  const months = Number(rentalMonthsMap.value[rentalId])
  return months >= 1 ? months : 1
}

export function setRentalMonths(rentalId: number, months: number): void {
  const safeMonths = Math.max(1, Math.round(months))
  const next = { ...rentalMonthsMap.value, [rentalId]: safeMonths }
  rentalMonthsMap.value = next
  try {
    localStorage.setItem(MONTHS_STORAGE_KEY, JSON.stringify(next))
  } catch {

  }
}

export function getBaseRentalPrice(type?: string | null): number {
  if (!type) return DEFAULT_PRICE
  return PRICE_BY_TYPE[type] ?? DEFAULT_PRICE
}

export function getRentalPrice(type?: string | null, beneficiary = false): number {
  return beneficiary ? 0 : getBaseRentalPrice(type)
}

export function getRentalTotalPrice(
  type?: string | null,
  months = 1,
  beneficiary = false,
): number {
  return getRentalPrice(type, beneficiary) * Math.max(1, Math.round(months))
}

export function formatMoney(amount: number): string {
  return `${amount.toLocaleString('ru-RU')} ₽`
}

export function getDueDate(taken: string, months = 1): Date | null {
  const start = new Date(taken)
  if (Number.isNaN(start.getTime())) return null

  const safeMonths = Math.max(1, Math.round(months))
  const targetMonth = start.getMonth() + safeMonths
  const due = new Date(start.getFullYear(), targetMonth, start.getDate())

  const expectedMonth = ((targetMonth % 12) + 12) % 12
  if (due.getMonth() !== expectedMonth) {
    due.setDate(0)
  }
  return due
}

export function getReturnCountdown(
  taken: string,
  returned: string | null,
  months = 1,
): {
  dueDateText: string
  text: string
  tone: 'ok' | 'warn' | 'danger' | 'done'
} {
  const due = getDueDate(taken, months)
  const dueDateText = due ? due.toLocaleDateString('ru-RU') : '—'

  if (returned) {
    const retDate = new Date(returned)
    const retText = Number.isNaN(retDate.getTime()) ? returned : retDate.toLocaleDateString('ru-RU')
    return {
      dueDateText,
      text: `Возвращён ${retText}`,
      tone: 'done',
    }
  }

  if (!due) {
    return { dueDateText: '—', text: 'Неизвестно', tone: 'ok' }
  }

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const diffDays = Math.round((due.getTime() - today) / 86_400_000)

  if (diffDays > 0) {
    return {
      dueDateText,
      text: `Осталось ${diffDays} дн.`,
      tone: diffDays <= 3 ? 'warn' : 'ok',
    }
  }
  if (diffDays === 0) {
    return {
      dueDateText,
      text: 'Сдать сегодня',
      tone: 'warn',
    }
  }
  return {
    dueDateText,
    text: `Просрочено на ${Math.abs(diffDays)} дн.`,
    tone: 'danger',
  }
}

const PENDING_BENEFICIARY_KEY = 'music_school_pending_beneficiaries'

function loadPendingUsernames(): string[] {
  try {
    const raw = localStorage.getItem(PENDING_BENEFICIARY_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function setPendingBeneficiaryUsername(username: string): void {
  const list = loadPendingUsernames()
  if (!list.includes(username)) {
    list.push(username)
    try {
      localStorage.setItem(PENDING_BENEFICIARY_KEY, JSON.stringify(list))
    } catch {
    }
  }
}

export function syncPendingBeneficiary(user?: { id?: number; username?: string } | null): void {
  if (!user?.id || !user?.username) return
  const list = loadPendingUsernames()
  if (!list.includes(user.username)) return

  setBeneficiaryUser(user.id, true)
  const rest = list.filter((u) => u !== user.username)
  try {
    localStorage.setItem(PENDING_BENEFICIARY_KEY, JSON.stringify(rest))
  } catch {

  }
}

export interface RentalRequest {
  id: string
  student_id: number | null
  user_id: number | null
  student_name: string
  instrument_id: number
  instrument_name: string
  instrument_type: string
  taken: string
  months: number
  created_at: string
  status: 'pending' | 'rejected'
  reject_comment?: string
}

const RENTAL_REQUESTS_KEY = 'rental_requests'

export function getRentalRequests(): RentalRequest[] {
  try {
    const raw = localStorage.getItem(RENTAL_REQUESTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveRentalRequests(list: RentalRequest[]) {
  try {
    localStorage.setItem(RENTAL_REQUESTS_KEY, JSON.stringify(list))
  } catch {
  }
}

export function addRentalRequest(
  req: Omit<RentalRequest, 'id' | 'created_at' | 'status'>,
): RentalRequest {
  const list = getRentalRequests()
  const item: RentalRequest = {
    ...req,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    created_at: new Date().toISOString(),
    status: 'pending',
  }
  list.unshift(item)
  saveRentalRequests(list)
  return item
}

export function removeRentalRequest(id: string) {
  saveRentalRequests(getRentalRequests().filter((r) => r.id !== id))
}

export function rejectRentalRequest(id: string, comment?: string) {
  const trimmed = comment?.trim()
  const list = getRentalRequests().map((r) =>
    r.id === id
      ? {
          ...r,
          status: 'rejected' as const,
          ...(trimmed ? { reject_comment: trimmed } : {}),
        }
      : r,
  )
  saveRentalRequests(list)
}