'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Eye, EyeOff, KeyRound, Loader2, Lock } from 'lucide-react'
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
      <Label htmlFor={id} className="text-[13px] font-medium text-[#001525]">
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

export default function ChangePasswordForm() {
  const [open, setOpen] = useState(false)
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
    setOpen(false)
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
      setOpen(false)
    } catch {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) {
    return (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-medium text-[#001525]">Password</p>
          <p className="text-xs text-gray-400 mt-1">Change the password you use to sign in</p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen(true)}
          className="h-10 rounded-full border-gray-200 px-5 text-sm font-medium text-[#001525] hover:bg-gray-50"
        >
          <KeyRound className="w-4 h-4 mr-2" />
          Change password
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <p className="text-[13px] font-medium text-[#001525]">Change password</p>
        <p className="text-xs text-gray-400 mt-1">
          Enter your current password, then choose a new one.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2 sm:max-w-[calc(50%-0.625rem)]">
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

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={handleCancel}
          disabled={submitting}
          className="h-11 rounded-full border-gray-200 px-6 text-sm font-medium"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={submitting}
          className="h-11 rounded-full bg-[#155dfc] px-6 text-sm font-medium text-white hover:bg-[#0f4fd8]"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Updating...
            </>
          ) : (
            'Update password'
          )}
        </Button>
      </div>
    </form>
  )
}
