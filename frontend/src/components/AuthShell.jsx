import { Droplets, MapPin, ShieldCheck, Waves } from 'lucide-react'

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-4xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:grid-cols-5">
        <div className="flex flex-col justify-between bg-[#0F172A] p-6 text-white md:col-span-2 md:p-8">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-700 bg-slate-800 text-sky-400">
                <Droplets className="h-5 w-5" />
              </div>
              <span className="text-base font-semibold tracking-tight">
                LakeGuard Bengaluru
              </span>
            </div>

            <h1 className="mt-6 text-xl font-semibold tracking-tight text-white">
              Civic Lake Pollution Monitoring
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Report sewage discharge, illegal dumping, and water contamination across Bengaluru&apos;s lakes with photo evidence and live resolution tracking.
            </p>
          </div>

          <div className="mt-8 space-y-3 border-t border-slate-800 pt-5 text-xs text-slate-300">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-sky-400" />
              <span>Geo-tagged landmark reporting for lake gates and inlets</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Waves className="h-4 w-4 shrink-0 text-sky-400" />
              <span>Direct triage workflow for lake conservation officials</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-sky-400" />
              <span>Role-based access for Citizens, Officials &amp; Admins</span>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 md:col-span-3">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
