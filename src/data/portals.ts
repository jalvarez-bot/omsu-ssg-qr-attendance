import { Download, LayoutDashboard, LogIn, LogOut, QrCode, Upload, UserPlus, UserRoundPlus, type LucideIcon } from 'lucide-react'
import type { Role } from '../types'

export type RouteId = 'home' | 'add-student' | 'upload-csv' | 'qr-codes' | 'create-account' | 'check-in' | 'check-out' | 'live' | 'export'

export interface Portal {
  id: Exclude<RouteId, 'home'>
  label: string
  short: string
  icon: LucideIcon
  roles: Role[]
}

const both: Role[] = ['ADMIN', 'SCANNER']
export const portals: Portal[] = [
  { id: 'add-student', label: 'Add Student', short: 'Add Student', icon: UserPlus, roles: ['ADMIN'] },
  { id: 'qr-codes', label: 'Generate QR Codes for Students', short: 'Generate QR Codes', icon: QrCode, roles: ['ADMIN'] },
  { id: 'create-account', label: 'Create Account', short: 'Create Account', icon: UserRoundPlus, roles: ['ADMIN'] },
  { id: 'upload-csv', label: 'Upload CSV', short: 'Upload CSV', icon: Upload, roles: ['ADMIN'] },
  { id: 'check-in', label: 'Scan QR (Check-In)', short: 'Scan Check-In', icon: LogIn, roles: both },
  { id: 'check-out', label: 'Scan QR (Check-Out)', short: 'Scan Check-Out', icon: LogOut, roles: both },
  { id: 'live', label: 'Live Dashboard', short: 'Live Dashboard', icon: LayoutDashboard, roles: ['ADMIN'] },
  { id: 'export', label: 'Export Attendance', short: 'Export Attendance', icon: Download, roles: ['ADMIN'] },
]
