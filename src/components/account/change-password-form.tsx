'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Eye, EyeOff, Loader2, Lock, ShieldCheck, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const MIN_PASSWORD_LENGTH = 8

const inputClass =
  'h-12 md:h-12 pl-10 pr-11 rounded-xl border-gray-200 bg-white text-sm text-[#001525] placeholder:text-gray-400'

interface PasswordFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
  hint?: string
  error?: string
}

function PasswordField({ id, label, value, onChange, autoComplete, hint, error }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-[15px] font-medium text-[#001525]">
        {label}
      </Label>
      <div className="relative">
        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-help` : undefined}
          className={`${inputClass} ${error ? 'border-red-300 focus-visible:ring-red-200' : ''}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {(error || hint) && (
        <p id={`${id}-help`} className={`text-xs ${error ? 'text-red-500' : 'text-gray-400'}`}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

interface ChangePasswordFormProps {
  /** Called after Cancel or a successful change, e.g. to close the dialog. */
  onDone?: () => void
}

export default function ChangePasswordForm({ onDone }: ChangePasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const tooShort = newPassword.length > 0 && newPassword.length < MIN_PASSWORD_LENGTH
  const mismatch = confirmPassword.length > 0 && confirmPassword !== newPassword

  const reset = () => {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setError('')
  }

  const handleCancel = () => {
    reset()
    onDone?.()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Please fill in all three fields')
      return
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH || newPassword !== confirmPassword) {
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/user/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        setError(
          response.status === 429
            ? 'Too many attempts. Please wait a minute and try again.'
            : result.error || 'Could not change your password. Please try again.'
        )
        return
      }

      toast.success('Password changed. Use your new password next time you sign in.')
      reset()
      onDone?.()
    } catch {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid gap-4">
        <div>
          <PasswordField
            id="current-password"
            label="Current password"
            value={currentPassword}
            onChange={setCurrentPassword}
            autoComplete="current-password"
          />
          <Link
            href="/forgot-password"
            className="mt-2 inline-block text-xs font-medium text-[#155dfc] hover:underline"
          >
            Forgot your current password?
          </Link>
        </div>
        <PasswordField
          id="new-password"
          label="New password"
          value={newPassword}
          onChange={setNewPassword}
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters`}
          error={tooShort ? `Must be at least ${MIN_PASSWORD_LENGTH} characters` : undefined}
        />
        <PasswordField
          id="confirm-password"
          label="Confirm new password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          autoComplete="new-password"
          error={mismatch ? 'Passwords do not match' : undefined}
        />
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleCancel}
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-full border-gray-200 bg-white hover:bg-gray-50 px-6 py-5 text-sm font-medium text-[#001525] shadow-[0_1px_2px_rgba(16,24,40,0.06)] transition-colors duration-200 hover:text-[#001525]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#155dfc] hover:bg-[#155dfc] px-6 py-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.06),0_10px_24px_-10px_rgba(21,93,252,0.55)] transition-shadow duration-200 hover:shadow-[0_1px_2px_rgba(16,24,40,0.08),0_16px_32px_-10px_rgba(21,93,252,0.65)] hover:text-white"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          )}
          {submitting ? 'Updating...' : 'Update password'}
        </Button>
      </div>
    </form>
  )
}
