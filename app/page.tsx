import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Nav */}
      <header className="border-b border-gray-800">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 md:px-8 py-4">
          <span className="text-lg font-bold tracking-tight">Presently</span>
          <div className="flex items-center gap-2 md:gap-3">
            <Link
              href="/demo"
              className="rounded-lg px-3 md:px-4 py-2 text-sm font-semibold text-gray-300 hover:text-white transition-colors"
            >
              Try the demo
            </Link>
            <Link
              href="/login"
              className="bg-blue-600 hover:bg-blue-500 rounded-lg px-3 md:px-4 py-2 text-sm font-semibold transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 md:px-8 pt-16 pb-20 md:pt-24 md:pb-28">
        <div className="max-w-2xl">
          <p className="text-blue-400 text-sm font-semibold uppercase tracking-wide mb-4">
            Attendance &amp; payroll, per company
          </p>
          <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
            Time tracking your team can&apos;t fake.
          </h1>
          <p className="text-gray-400 text-lg mb-8">
            Presently is a multi-tenant attendance platform. Every client gets their own isolated
            company, a photo-verified kiosk for clocking in and out, live attendance visibility,
            and automatic payroll — set up by you, run by them.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/demo"
              className="bg-blue-600 hover:bg-blue-500 rounded-xl px-6 py-3 text-base font-semibold transition-colors"
            >
              Try the demo
            </Link>
            <Link
              href="/login"
              className="bg-gray-800 hover:bg-gray-700 rounded-xl px-6 py-3 text-base font-semibold transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* Visual mockup */}
      <section className="max-w-6xl mx-auto px-4 md:px-8 pb-20 md:pb-28">
        <div className="bg-gray-800 rounded-2xl p-4 md:p-8 border border-gray-700">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Mock kiosk panel */}
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-700">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-4">Kiosk</p>
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full border-2 border-dashed border-blue-500 flex items-center justify-center mb-4 text-2xl">
                  🙂
                </div>
                <p className="text-gray-400 text-sm mb-4">Enter your 4-digit PIN</p>
                <div className="flex gap-2 mb-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="w-9 h-9 border-2 border-gray-700 rounded-lg flex items-center justify-center text-sm"
                    >
                      {i < 3 ? '●' : ''}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 w-full max-w-[220px]">
                  {Array.from({ length: 9 }, (_, i) => (
                    <div key={i} className="bg-gray-800 rounded-lg py-3 text-center text-sm text-gray-500">
                      {i + 1}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Mock dashboard panel */}
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-700">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-4">Admin dashboard</p>
              <div className="flex flex-col gap-2">
                {[
                  { name: 'Maria Santos', time: '8:02 AM', status: 'On time', color: 'bg-green-900 text-green-400' },
                  { name: 'Juan Dela Cruz', time: '8:14 AM', status: 'Late', color: 'bg-yellow-900 text-yellow-400' },
                  { name: 'Ana Reyes', time: '—', status: 'Absent', color: 'bg-gray-700 text-gray-400' },
                ].map((row) => (
                  <div
                    key={row.name}
                    className="flex items-center justify-between bg-gray-800 rounded-lg px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold">{row.name}</p>
                      <p className="text-xs text-gray-500">{row.time}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full font-semibold ${row.color}`}>
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 md:px-8 pb-20 md:pb-28">
        <h2 className="text-2xl md:text-3xl font-bold mb-2">Everything one company needs to run attendance</h2>
        <p className="text-gray-400 mb-10">Nothing shared across clients — every company is its own isolated tenant.</p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: '📸',
              title: 'Biometric-style kiosk',
              desc: 'Employees clock in and out with a PIN and a webcam photo, so every entry has visual proof attached.',
            },
            {
              icon: '🏢',
              title: 'Per-company isolation',
              desc: 'Each client’s employees, logs, and payroll live in their own walled-off account. No cross-visibility, ever.',
            },
            {
              icon: '📊',
              title: 'Live attendance dashboard',
              desc: 'Today’s and weekly views update in real time, with photo and location proof on every log.',
            },
            {
              icon: '💰',
              title: 'Automatic payroll',
              desc: 'Regular and overtime hours are computed for you, week by week, ready to review and save.',
            },
          ].map((f) => (
            <div key={f.title} className="bg-gray-800 rounded-xl p-5 border border-gray-700">
              <div className="text-2xl mb-3">{f.icon}</div>
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-gray-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-4 md:px-8 pb-20 md:pb-28">
        <h2 className="text-2xl md:text-3xl font-bold mb-10">How it works</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: '1',
              title: 'Your account is set up',
              desc: 'We create your company account and hand you an admin login — no self-signup, so every account is provisioned intentionally.',
            },
            {
              step: '2',
              title: 'You manage your team',
              desc: 'Add employees, assign PINs and daily rates, and get a dedicated kiosk link for your location.',
            },
            {
              step: '3',
              title: 'Employees clock in on the kiosk',
              desc: 'A PIN and a photo record each time in and out. Your dashboard, logs, and payroll update automatically.',
            },
          ].map((s) => (
            <div key={s.step} className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold mb-4">
                {s.step}
              </div>
              <h3 className="font-semibold mb-2">{s.title}</h3>
              <p className="text-sm text-gray-400">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="max-w-6xl mx-auto px-4 md:px-8 pb-20 md:pb-28">
        <div className="bg-gradient-to-br from-blue-900 to-gray-800 rounded-2xl p-8 md:p-12 text-center border border-blue-800">
          <h2 className="text-2xl md:text-3xl font-bold mb-3">See it before you commit to it</h2>
          <p className="text-gray-300 mb-8 max-w-xl mx-auto">
            Walk through a sandboxed version of the kiosk and dashboard — no account, no setup, nothing saved.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/demo"
              className="bg-blue-600 hover:bg-blue-500 rounded-xl px-6 py-3 text-base font-semibold transition-colors"
            >
              Try the demo
            </Link>
            <Link
              href="/login"
              className="bg-gray-800 hover:bg-gray-700 rounded-xl px-6 py-3 text-base font-semibold transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-800">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-gray-500">
          <span>© {new Date().getFullYear()} Presently.</span>
          <div className="flex gap-4">
            <Link href="/demo" className="hover:text-gray-300 transition-colors">Demo</Link>
            <Link href="/login" className="hover:text-gray-300 transition-colors">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
