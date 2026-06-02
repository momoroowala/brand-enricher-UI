'use client';

import { useState } from 'react';
import { Check, KeyRound, Plug, Unplug } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Modal, ModalHeader, Button, StatusDot } from '../ui/primitives';

// WIRE BACKEND HERE: on connect, validate the key and fetch the real credit
// balance from Hunter / Prospeo. These mock balances stand in for that call.
const MOCK_BALANCE = { hunter: 4980, prospeo: 920 };

function mask(key: string) {
  if (key.length <= 8) return '••••••••';
  return `${key.slice(0, 4)}••••••••${key.slice(-4)}`;
}

function KeyCard({
  name,
  blurb,
  connected,
  maskedKey,
  credits,
  onConnect,
  onDisconnect,
}: {
  name: string;
  blurb: string;
  connected: boolean;
  maskedKey?: string;
  credits: number | null;
  onConnect: (key: string) => void;
  onDisconnect: () => void;
}) {
  const [val, setVal] = useState('');

  if (connected) {
    return (
      <div className="rounded-md border border-olive-200 bg-olive-50/50 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StatusDot tone="ok" pulse />
            <span className="text-sm font-semibold text-ink">{name} account live</span>
          </div>
          <Button size="sm" variant="ghost" onClick={onDisconnect}>
            <Unplug size={13} /> Disconnect
          </Button>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-muted">
          <span className="font-mono">{maskedKey}</span>
          {credits != null && (
            <span className="tabular-nums">
              <strong className="text-ink">{credits.toLocaleString()}</strong> credits remaining
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-rule bg-surface-50 p-4">
      <div className="flex items-center gap-2">
        <KeyRound size={15} className="text-muted" />
        <span className="text-sm font-semibold text-ink">{name}</span>
      </div>
      <p className="mt-1 text-xs text-muted">{blurb}</p>
      <div className="mt-3 flex gap-2">
        <input
          type="password"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder={`Paste your ${name} API key`}
          className="h-9 flex-1 rounded-md border border-rule bg-paper px-3 text-sm text-ink placeholder:text-muted/70
            focus:border-olive-400 focus:outline-none focus:ring-2 focus:ring-olive-500/20"
        />
        <Button variant="olive" onClick={() => val.trim() && onConnect(val.trim())} disabled={!val.trim()}>
          <Plug size={14} /> Connect
        </Button>
      </div>
    </div>
  );
}

export default function SettingsPanel() {
  const open = useStore((s) => s.modal === 'settings');
  const closeModal = useStore((s) => s.closeModal);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);

  return (
    <Modal open={open} onClose={closeModal} size="md" labelledBy="settings-title">
      <ModalHeader
        id="settings-title"
        title="API keys & settings"
        subtitle="Connect enrichment providers. Keys are stored locally and unlock their fields in the grid."
        onClose={closeModal}
      />
      <div className="space-y-3 overflow-y-auto px-6 py-5">
        <KeyCard
          name="Hunter"
          blurb="Unlocks decision-maker name + email columns. 1 credit per brand enriched."
          connected={!!settings.hunterKey}
          maskedKey={mask(settings.hunterKey)}
          credits={settings.hunterCredits}
          onConnect={(key) => setSettings({ hunterKey: key, hunterCredits: MOCK_BALANCE.hunter })}
          onDisconnect={() => setSettings({ hunterKey: '', hunterCredits: null })}
        />
        <KeyCard
          name="Prospeo"
          blurb="Unlocks decision-maker direct phone numbers. 1 credit per brand enriched."
          connected={!!settings.prospeoKey}
          maskedKey={mask(settings.prospeoKey)}
          credits={settings.prospeoCredits}
          onConnect={(key) => setSettings({ prospeoKey: key, prospeoCredits: MOCK_BALANCE.prospeo })}
          onDisconnect={() => setSettings({ prospeoKey: '', prospeoCredits: null })}
        />
        <div className="flex items-start gap-2 rounded-md bg-surface-100 p-3 text-xs text-muted">
          <Check size={14} className="mt-0.5 shrink-0 text-ok" />
          <span>
            Website, email, phone, and contact-form enrichment are covered by ATP and need no key. Hunter and
            Prospeo are optional — connect them only if you want decision-maker contacts.
          </span>
        </div>
      </div>
    </Modal>
  );
}
