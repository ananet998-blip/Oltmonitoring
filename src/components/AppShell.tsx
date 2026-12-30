import React, { useState } from 'react';
import {
  Activity,
  Bell,
  FileBarChart2,
  LayoutDashboard,
  Menu,
  Network,
  RadioTower,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { ViewKey } from '../types';

interface AppShellProps {
  activeView: ViewKey;
  onNavigate: (view: ViewKey) => void;
  activeAlertCount: number;
  criticalAlertCount: number;
  audioMuted: boolean;
  onToggleAudio: () => void;
  onSimulateFault: () => void;
  pollingPaused: boolean;
  pollIntervalSec: number;
  bridgeAvailable: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: { key: ViewKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Dasbor', icon: LayoutDashboard },
  { key: 'onts', label: 'Perangkat ONT', icon: RadioTower },
  { key: 'alerts', label: 'Alert & Alarm', icon: Bell },
  { key: 'snmp', label: 'Koneksi SNMP', icon: Network },
  { key: 'reports', label: 'Laporan Otomatis', icon: FileBarChart2 },
];

const VIEW_TITLE: Record<ViewKey, string> = {
  dashboard: 'Ringkasan Dasbor',
  onts: 'Perangkat ONT',
  alerts: 'Alert & Alarm',
  snmp: 'Koneksi SNMP',
  reports: 'Laporan Otomatis',
};

export function AppShell({
  activeView,
  onNavigate,
  activeAlertCount,
  criticalAlertCount,
  audioMuted,
  onToggleAudio,
  onSimulateFault,
  pollingPaused,
  pollIntervalSec,
  bridgeAvailable,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (key: ViewKey) => {
    onNavigate(key);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Brand Zone */}
      <div className="flex h-14 items-center justify-between px-5 border-b border-slate-200">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 rounded"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#1D4ED8] text-white">
            <Activity className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span className="text-[14px] font-bold tracking-tight text-slate-900 whitespace-nowrap">
            ASWNET
            <span className="ml-1 font-medium text-slate-500">OLT</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          aria-label="Tutup menu navigasi"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navigasi utama">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
          const isActive = activeView === key;
          const showAlertCount = key === 'alerts' && activeAlertCount > 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleNav(key)}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#1D4ED8]' : 'text-slate-400'}`}
                />
                <span className="truncate">{label}</span>
              </span>
              {showAlertCount && (
                <span
                  className={`font-mono text-[11px] font-semibold tabular-nums ${
                    criticalAlertCount > 0 ? 'text-[#DC2626]' : 'text-[#D97706]'
                  }`}
                >
                  {activeAlertCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Polling mode summary (unboxed, quiet, real state) */}
      <div className="border-t border-slate-200 px-5 py-3.5 text-xs text-slate-500">
        <div className="flex items-center justify-between">
          <span>Mode SNMP</span>
          <span className="font-medium text-slate-700">
            {bridgeAvailable ? 'Live + Simulasi' : 'Simulasi'}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span>Interval Poll</span>
          <span className="font-mono tabular-nums text-slate-700">
            {pollingPaused ? 'Dijeda' : `${pollIntervalSec} dtk`}
          </span>
        </div>
      </div>

      {/* Operator Account */}
      <div className="border-t border-slate-200 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-700 border border-slate-200">
            AN
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-slate-900">Admin NOC</p>
            <p className="truncate text-[12px] text-slate-500">ASWNET Fiber Ops</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30 transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-lg">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0 lg:pl-64">
        {/* Top Bar Contract: Breadcrumb on left, 2 compact actions on right */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-4 w-4" />
            </button>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-[13px] min-w-0 truncate"
            >
              <span className="hidden sm:inline font-medium text-slate-500 whitespace-nowrap">
                ASWNET OLTMONITORING
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate whitespace-nowrap">
                {VIEW_TITLE[activeView]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleAudio}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                audioMuted
                  ? 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100'
              }`}
              title={audioMuted ? 'Aktifkan suara alarm kritis' : 'Bisukan suara alarm'}
            >
              {audioMuted ? (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#1D4ED8]" />
              )}
              <span className="hidden sm:inline">{audioMuted ? 'Suara Bisu' : 'Suara Aktif'}</span>
            </button>

            <button
              type="button"
              onClick={onSimulateFault}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0 min-h-[34px]"
            >
              <Zap className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Simulasikan Gangguan</span>
              <span className="md:hidden">Uji Alert</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
