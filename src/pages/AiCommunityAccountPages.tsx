import React, { useState } from 'react';
import { Bell, Bot, HelpCircle, Send, Settings, Users } from 'lucide-react';
import { useAgri } from '../context/AgriContext';

export const AiFarmingAssistantPage: React.FC = () => {
  const { fields, equipment } = useAgri();
  const [language, setLanguage] = useState<'en' | 'kn' | 'hi'>('en');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'model'; text: string }>>([
    {
      role: 'model',
      text: 'Namaskara! Ask me in English, ಕನ್ನಡ (Kannada), or हिन्दी (Hindi) about machinery selection, soil prep, drone spraying wind limits, or AgriVerse per-acre billing.',
    },
  ]);

  const quickPrompts: Record<'en' | 'kn' | 'hi', string[]> = {
    en: [
      'Which machine is best for 4 acres of wet paddy land preparation?',
      'How does AgriVerse prevent double billing when a tractor overlaps?',
      'Is 22 km/h wind safe for drone spraying?',
    ],
    kn: [
      '4 ಎಕರೆ ಭತ್ತದ ಗದ್ದೆ ಉಳುಮೆಗೆ ಯಾವ ಯಂತ್ರ ಉತ್ತಮವಾಗಿದೆ?',
      'ಡ್ರೋನ್ ಸಿಂಪಡಣೆಗೆ ಗಾಳಿಯ ವೇಗ ಎಷ್ಟಿರಬೇಕು?',
    ],
    hi: [
      '4 एकड़ धान की खेती की तैयारी के लिए कौन सी मशीन सबसे अच्छी है?',
      'जीपीएस सीमा से बाहर जाने पर बिल कैसे तय होता है?',
    ],
  };

  const sendMessage = async (textToSend?: string) => {
    const queryText = (textToSend ?? input).trim();
    if (!queryText || loading) return;

    const nextMessages = [...messages, { role: 'user' as const, text: queryText }];
    setMessages(nextMessages);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          language,
          history: nextMessages.slice(0, -1),
          farmContext: {
            fieldsCount: fields.length,
            primaryField: fields[0]?.name,
            primaryCrop: fields[0]?.cropType,
            availableCategoriesCount: equipment.length,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Assistant request failed');
      setMessages((prev) => [...prev, { role: 'model', text: data.reply || '' }]);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to reach AI assistant.';
      setMessages((prev) => [...prev, { role: 'model', text: `Error: ${errMsg}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#A3E635]">Multilingual Agronomy Advisor</div>
          <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
            AI Farming Assistant
          </h1>
        </div>
        <div className="flex items-center gap-1 bg-[#111916] p-1 rounded-lg border border-white/10 text-xs">
          {(
            [
              { code: 'en', label: 'English' },
              { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
              { code: 'hi', label: 'हिन्दी (Hindi)' },
            ] as const
          ).map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLanguage(l.code)}
              className={`px-3 py-1.5 rounded-md cursor-pointer ${
                language === l.code ? 'bg-[#A3E635] text-[#0B100E] font-semibold' : 'text-[#97A89E]'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#111916] p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {quickPrompts[language].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendMessage(q)}
              className="px-3 py-1.5 rounded-lg bg-[#0B100E] border border-white/10 text-xs text-[#C2D0C7] hover:border-[#A3E635] text-left cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="h-[380px] overflow-y-auto space-y-3 p-3 rounded-xl bg-[#0B100E] border border-white/10">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'ml-auto bg-[#16221D] border border-[#A3E635]/30 text-[#F3F7F4]'
                  : 'bg-[#121917] border border-white/10 text-[#DCE7E0]'
              }`}
            >
              <div className="text-[11px] font-medium text-[#A3E635] mb-1 flex items-center gap-1">
                {m.role === 'model' && <Bot className="w-3.5 h-3.5" />}
                <span>{m.role === 'model' ? 'AgriVerse AI' : 'You'}</span>
              </div>
              {m.text}
            </div>
          ))}
          {loading && <div className="text-xs text-[#97A89E] px-2">Thinking...</div>}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'kn'
                ? 'ಕನ್ನಡದಲ್ಲಿ ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆ ಕೇಳಿ...'
                : language === 'hi'
                  ? 'हिन्दी में अपना प्रश्न पूछें...'
                  : 'Ask about crop prep, equipment rates, or GPS tracking...'
            }
            className="flex-1 rounded-lg bg-[#0B100E] border border-white/15 px-4 py-2.5 text-sm text-[#F3F7F4] focus:outline-none focus:border-[#A3E635]"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export const CommunitySharingPage: React.FC = () => {
  const { villagePools, equipment, joinVillagePool, createVillagePool } = useAgri();
  const [village, setVillage] = useState('Maddur');
  const [eqId, setEqId] = useState(equipment[4]?.id || equipment[0].id);
  const [targetAcres, setTargetAcres] = useState(15);
  const [myAcres, setMyAcres] = useState(3.5);
  const [scheduledDate, setScheduledDate] = useState('2026-12-16');
  const [joinAcresMap, setJoinAcresMap] = useState<Record<string, number>>({});

  const handleCreatePool = (e: React.FormEvent) => {
    e.preventDefault();
    const eq = equipment.find((x) => x.id === eqId) || equipment[0];
    createVillagePool({
      village,
      equipmentId: eq.id,
      equipmentName: eq.name,
      targetAcres,
      committedAcres: myAcres,
      transportCostTotal: 1400,
      scheduledDate,
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-medium text-[#A3E635]">Village Equipment Sharing</div>
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
          Co-Op Machinery Pools & Shared Transport
        </h1>
        <p className="text-sm text-[#97A89E] mt-1">
          Pool neighboring farm plots in your village to split heavy harvester and laser leveller mobilization costs equally.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          {villagePools.map((pool) => {
            const perFarmerTransport = Math.round(pool.transportCostTotal / pool.participantCount);
            const pct = Math.min(100, Math.round((pool.committedAcres / pool.targetAcres) * 100));
            const joinVal = joinAcresMap[pool.id] ?? 2.5;
            return (
              <div key={pool.id} className="rounded-2xl border border-white/10 bg-[#111916] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#A3E635]">
                      {pool.village} Village · Scheduled {pool.scheduledDate} · {pool.status.toUpperCase()}
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#F3F7F4] mt-0.5">
                      {pool.equipmentName}
                    </h2>
                    <div className="text-xs text-[#97A89E]">
                      Organized by {pool.creatorName} · {pool.participantCount} farmers joined
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-[#97A89E]">Split Transport Cost</div>
                    <div className="font-mono text-lg font-bold text-[#A3E635] tabular-nums">
                      ₹{perFarmerTransport}/farmer
                    </div>
                    <div className="text-[11px] text-[#7F9187]">(vs ₹{pool.transportCostTotal} solo)</div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-[#97A89E] mb-1">
                    <span>Committed Acreage</span>
                    <span className="font-mono text-[#F3F7F4] tabular-nums">
                      {pool.committedAcres} / {pool.targetAcres} acres ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0B100E] overflow-hidden">
                    <div className="h-full bg-[#A3E635]" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={joinVal}
                    onChange={(e) =>
                      setJoinAcresMap((prev) => ({ ...prev, [pool.id]: Number(e.target.value) }))
                    }
                    className="w-24 rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs font-mono text-[#F3F7F4]"
                  />
                  <button
                    type="button"
                    onClick={() => joinVillagePool(pool.id, joinVal)}
                    className="px-4 py-2 rounded-lg bg-[#A3E635] text-[#0B100E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Join Pool with Acres</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleCreatePool}
          className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Start New Village Pool</h2>
          <input
            type="text"
            required
            value={village}
            onChange={(e) => setVillage(e.target.value)}
            placeholder="Village Name"
            className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
          />
          <select
            value={eqId}
            onChange={(e) => setEqId(e.target.value)}
            className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs text-[#F3F7F4]"
          >
            {equipment.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} ({e.category})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-[#97A89E]">
              Target Pool Acres
              <input
                type="number"
                min={5}
                value={targetAcres}
                onChange={(e) => setTargetAcres(Number(e.target.value))}
                className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs font-mono text-[#F3F7F4]"
              />
            </label>
            <label className="text-xs text-[#97A89E]">
              Your Committed Acres
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={myAcres}
                onChange={(e) => setMyAcres(Number(e.target.value))}
                className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs font-mono text-[#F3F7F4]"
              />
            </label>
          </div>
          <input
            type="date"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs font-mono text-[#F3F7F4]"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold cursor-pointer"
          >
            Launch Sharing Pool
          </button>
        </form>
      </div>
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const { notifications, markNotificationRead } = useAgri();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <Bell className="w-5 h-5 text-[#A3E635]" />
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4]">Notifications</h1>
      </div>

      <div className="space-y-3">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`p-4 rounded-xl border flex flex-wrap items-start justify-between gap-4 ${
              n.read ? 'bg-[#111916] border-white/10' : 'bg-[#16221D] border-[#A3E635]/40'
            }`}
          >
            <div className="space-y-1">
              <div className="text-xs font-mono text-[#A3E635] uppercase">
                {n.category} · {n.createdAt}
              </div>
              <div className="text-sm font-semibold text-[#F3F7F4]">{n.title}</div>
              <p className="text-xs text-[#C2D0C7]">{n.message}</p>
            </div>
            {!n.read && (
              <button
                type="button"
                onClick={() => markNotificationRead(n.id)}
                className="px-3 py-1.5 rounded bg-[#0B100E] border border-white/15 text-xs text-[#F3F7F4] cursor-pointer"
              >
                Mark Read
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ProfileSettingsPage: React.FC = () => {
  const { profile, registerProfile, offlineQueue, syncOfflineQueue, switchDemoRole } = useAgri();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [phone, setPhone] = useState(profile.phone);
  const [village, setVillage] = useState(profile.village);
  const [district, setDistrict] = useState(profile.district);

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="flex items-center gap-2">
        <Settings className="w-5 h-5 text-[#A3E635]" />
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4]">Profile & Settings</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void registerProfile({
            role: profile.role,
            displayName,
            phone,
            village,
            district,
          });
        }}
        className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="text-xs text-[#97A89E]">
            Display Name
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
            />
          </label>
          <label className="text-xs text-[#97A89E]">
            Mobile Number
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm font-mono text-[#F3F7F4]"
            />
          </label>
          <label className="text-xs text-[#97A89E]">
            Village
            <input
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
            />
          </label>
          <label className="text-xs text-[#97A89E]">
            District
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
            />
          </label>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold cursor-pointer"
        >
          Save Settings
        </button>
      </form>

      <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-[#F3F7F4]">Active Role & Offline Queue</h2>
        <div className="flex flex-wrap gap-2">
          {(['farmer', 'owner', 'operator', 'admin'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => switchDemoRole(r)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                profile.role === r ? 'bg-[#A3E635] text-[#0B100E]' : 'bg-[#0B100E] border border-white/15 text-[#97A89E]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <div className="pt-2 text-xs text-[#97A89E] flex items-center justify-between">
          <span>Offline Queued Bookings: {offlineQueue.length}</span>
          {offlineQueue.length > 0 && (
            <button
              type="button"
              onClick={() => void syncOfflineQueue()}
              className="px-3 py-1 rounded bg-[#A3E635] text-[#0B100E] font-semibold cursor-pointer"
            >
              Sync Queued Bookings
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const HelpSupportPage: React.FC = () => {
  const { showToast } = useAgri();
  const [topic, setTopic] = useState('GPS Boundary Dispute');
  const [message, setMessage] = useState('');

  const faqs = [
    {
      q: 'Why does AgriVerse show a RED boundary before service starts?',
      a: 'Red indicates the assigned land boundary before work begins or whenever an operator exits the polygon. It switches to Green strictly while the operator is working inside the verified land.',
    },
    {
      q: 'Am I charged twice if the tractor crosses the same headland strip twice?',
      a: 'No. AgriVerse CoverageGridEngine records unique polygon-interior cells only once. Overlapping passes are ignored in verified area calculations.',
    },
    {
      q: 'How do I book machinery when mobile internet is weak at my farm?',
      a: 'Use "Save Request Offline" on the Booking Checkout page. Your request is stored safely on your device and synced automatically once connectivity returns.',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="flex items-center gap-2">
        <HelpCircle className="w-5 h-5 text-[#A3E635]" />
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4]">Help & Support</h1>
      </div>

      <div className="space-y-3">
        {faqs.map((item) => (
          <div key={item.q} className="rounded-xl border border-white/10 bg-[#111916] p-5 space-y-1.5">
            <h2 className="font-display text-sm font-semibold text-[#F3F7F4]">{item.q}</h2>
            <p className="text-xs text-[#97A89E] leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!message.trim()) return;
          setMessage('');
          showToast('Support ticket logged with AgriVerse Rural Helpdesk.');
        }}
        className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Contact Rural Support Desk</h2>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
        >
          <option>GPS Boundary Dispute</option>
          <option>Razorpay Settlement / Refund</option>
          <option>Operator KYC Verification</option>
          <option>Machinery Breakdown Support</option>
        </select>
        <textarea
          rows={3}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your issue or booking ID..."
          className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
        />
        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold cursor-pointer"
        >
          Submit Support Ticket
        </button>
      </form>
    </div>
  );
};
