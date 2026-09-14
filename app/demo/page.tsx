'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

interface DemoEmployee {
  id: string
  name: string
  pin: string
}

interface DemoLog {
  timeIn: string | null
  timeOut: string | null
}

const DEMO_EMPLOYEES: DemoEmployee[] = [
  { id: '1', name: 'Maria Santos', pin: '1234' },
  { id: '2', name: 'Juan Dela Cruz', pin: '2345' },
  { id: '3', name: 'Ana Reyes', pin: '3456' },
  { id: '4', name: 'Mark Lopez', pin: '4567' },
]

type Mode = 'in' | 'out' | null
type Stage = 'select_mode' | 'pin' | 'capturing' | 'done' | 'error'

function formatTime(date: Date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function DemoPage() {
  const [logs, setLogs] = useState<Record<string, DemoLog>>({})
  const [mode, setMode] = useState<Mode>(null)
  const [pin, setPin] = useState('')
  const [stage, setStage] = useState<Stage>('select_mode')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [cameraAvailable, setCameraAvailable] = useState(true)
  const [flash, setFlash] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  useEffect(() => stopCamera, [])

  function selectMode(selected: 'in' | 'out') {
    setMode(selected)
    setStage('pin')
    setPin('')
    setError('')
  }

  function backToModeSelect() {
    stopCamera()
    setMode(null)
    setStage('select_mode')
    setPin('')
    setError('')
  }

  function goToError(msg: string) {
    setError(msg)
    setStage('error')
    setTimeout(() => {
      setError('')
      setPin('')
      setStage('pin')
    }, 1500)
  }

  async function startCapture(employee: DemoEmployee) {
    setStage('capturing')
    setCameraAvailable(true)

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }
    } catch {
      setCameraAvailable(false)
    }

    setTimeout(() => {
      setFlash(true)
      setTimeout(() => {
        setFlash(false)
        stopCamera()
        commitLog(employee)
      }, 250)
    }, 1100)
  }

  function commitLog(employee: DemoEmployee) {
    const now = new Date()

    setLogs((prev) => {
      const existing = prev[employee.id] ?? { timeIn: null, timeOut: null }
      if (mode === 'in') {
        return { ...prev, [employee.id]: { ...existing, timeIn: formatTime(now) } }
      }
      return { ...prev, [employee.id]: { ...existing, timeOut: formatTime(now) } }
    })

    setMessage(`${mode === 'in' ? 'Time In' : 'Time Out'} recorded for ${employee.name}`)
    setStage('done')

    setTimeout(() => {
      setMessage('')
      backToModeSelect()
    }, 2500)
  }

  function handlePinDigit(digit: string) {
    if (pin.length >= 4) return
    const newPin = pin + digit
    setPin(newPin)
    if (newPin.length === 4) processPin(newPin)
  }

  function handleBackspace() {
    setPin((p) => p.slice(0, -1))
  }

  function processPin(enteredPin: string) {
    const employee = DEMO_EMPLOYEES.find((e) => e.pin === enteredPin)
    if (!employee) {
      goToError('Invalid PIN')
      return
    }

    const existing = logs[employee.id]

    if (mode === 'in') {
      if (existing?.timeIn) {
        goToError(`${employee.name} already timed in`)
        return
      }
    } else {
      if (!existing?.timeIn) {
        goToError(`${employee.name} hasn't timed in yet`)
        return
      }
      if (existing?.timeOut) {
        goToError(`${employee.name} already timed out`)
        return
      }
    }

    startCapture(employee)
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <header className="border-b border-gray-800">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 md:px-8 py-4">
          <Link href="/" className="text-lg font-bold tracking-tight">Presently</Link>
          <Link href="/login" className="text-sm text-gray-400 hover:text-white underline">
            Sign in →
          </Link>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 md:px-8 py-6">
        <div className="bg-blue-900/40 border border-blue-800 text-blue-200 text-sm rounded-xl px-4 py-3 mb-6">
          This is a live sandbox — nothing here is saved or connects to a real account. Refresh to reset it.
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Kiosk panel */}
          <div className="bg-gray-800 rounded-2xl p-6">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Simulated kiosk</p>
            <p className="text-gray-500 text-xs mb-6">
              Demo PINs — Maria: 1234 · Juan: 2345 · Ana: 3456 · Mark: 4567
            </p>

            <div className="max-w-sm mx-auto">
              {stage === 'select_mode' && (
                <div className="text-center">
                  <h2 className="text-xl font-bold mb-6">Select an action</h2>
                  <div className="flex flex-col gap-3">
                    <button
                      onClick={() => selectMode('in')}
                      className="bg-green-600 hover:bg-green-500 rounded-xl py-6 text-xl font-bold transition-colors"
                    >
                      Time In
                    </button>
                    <button
                      onClick={() => selectMode('out')}
                      className="bg-blue-600 hover:bg-blue-500 rounded-xl py-6 text-xl font-bold transition-colors"
                    >
                      Time Out
                    </button>
                  </div>
                </div>
              )}

              {(stage === 'pin' || stage === 'error') && (
                <div className="text-center">
                  <div className="flex items-center justify-between mb-2">
                    <button onClick={backToModeSelect} className="text-gray-400 text-sm underline">
                      ← Back
                    </button>
                    <span
                      className={`text-sm font-semibold px-3 py-1 rounded-full ${
                        mode === 'in' ? 'bg-green-900 text-green-400' : 'bg-blue-900 text-blue-400'
                      }`}
                    >
                      {mode === 'in' ? 'Time In' : 'Time Out'}
                    </span>
                  </div>

                  <p className="text-gray-400 mb-4 mt-4">Enter your 4-digit PIN</p>

                  <div className="flex justify-center gap-3 mb-4">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="w-11 h-11 border-2 border-gray-600 rounded-lg flex items-center justify-center text-xl"
                      >
                        {pin[i] ? '●' : ''}
                      </div>
                    ))}
                  </div>

                  {error && <p className="text-red-400 mb-3 text-sm">{error}</p>}

                  <div className="grid grid-cols-3 gap-2">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                      <button
                        key={digit}
                        onClick={() => handlePinDigit(digit)}
                        disabled={stage === 'error'}
                        className="bg-gray-700 hover:bg-gray-600 active:bg-gray-500 disabled:opacity-50 rounded-xl py-4 text-xl font-semibold transition-colors"
                      >
                        {digit}
                      </button>
                    ))}
                    <button
                      onClick={handleBackspace}
                      disabled={stage === 'error'}
                      className="bg-gray-700 hover:bg-gray-600 active:bg-gray-500 disabled:opacity-50 rounded-xl py-4 text-lg font-semibold transition-colors"
                    >
                      ⌫
                    </button>
                    <button
                      onClick={() => handlePinDigit('0')}
                      disabled={stage === 'error'}
                      className="bg-gray-700 hover:bg-gray-600 active:bg-gray-500 disabled:opacity-50 rounded-xl py-4 text-xl font-semibold transition-colors"
                    >
                      0
                    </button>
                    <div />
                  </div>
                </div>
              )}

              {stage === 'capturing' && (
                <div className="text-center">
                  <p className="text-gray-400 mb-4">Verifying your check-in…</p>
                  <div className="relative w-48 h-48 mx-auto rounded-full overflow-hidden border-4 border-blue-500 bg-gray-900 flex items-center justify-center">
                    {cameraAvailable ? (
                      <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-6xl">🙂</span>
                    )}
                    {flash && <div className="absolute inset-0 bg-white animate-pulse" />}
                  </div>
                  <p className="text-gray-500 text-sm mt-4">Hold still…</p>
                </div>
              )}

              {stage === 'done' && (
                <div className="text-center py-8">
                  <div className="text-5xl mb-4">✓</div>
                  <p className="text-xl font-semibold">{message}</p>
                  <p className="text-gray-500 text-sm mt-4">Resetting…</p>
                </div>
              )}
            </div>
          </div>

          {/* Dashboard panel */}
          <div className="bg-gray-800 rounded-2xl p-6">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-4">
              Simulated admin dashboard — Today
            </p>

            <div className="bg-gray-900 rounded-xl overflow-hidden">
              {DEMO_EMPLOYEES.map((employee, i) => {
                const log = logs[employee.id]
                const badge = !log?.timeIn
                  ? { label: 'Not clocked in', color: 'bg-gray-700 text-gray-400' }
                  : !log.timeOut
                    ? { label: 'Clocked in', color: 'bg-green-900 text-green-400' }
                    : { label: 'Completed', color: 'bg-blue-900 text-blue-400' }

                return (
                  <div
                    key={employee.id}
                    className={`flex items-center justify-between gap-3 p-4 ${
                      i < DEMO_EMPLOYEES.length - 1 ? 'border-b border-gray-800' : ''
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-sm">{employee.name}</p>
                      <p className="text-xs text-gray-500">
                        In {log?.timeIn ?? '—'} · Out {log?.timeOut ?? '—'}
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full font-semibold whitespace-nowrap ${badge.color}`}>
                      {badge.label}
                    </span>
                  </div>
                )
              })}
            </div>

            <p className="text-gray-500 text-xs mt-4">
              In the real product, this view also shows the photo and location captured at each check-in.
            </p>
          </div>
        </div>

        <div className="text-center mt-10 pb-10">
          <p className="text-gray-400 mb-4">Like what you see?</p>
          <Link
            href="/login"
            className="inline-block bg-blue-600 hover:bg-blue-500 rounded-xl px-6 py-3 text-base font-semibold transition-colors"
          >
            Contact us to get your company set up
          </Link>
        </div>
      </div>
    </div>
  )
}
