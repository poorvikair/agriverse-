import React, { useState } from 'react';
import { ShieldCheck, Tractor, UserCheck, Wrench } from 'lucide-react';
import { useAgri } from '../context/AgriContext';
import { UserRole } from '../types';

export const LoginPage: React.FC = () => {
  const { firebaseUser, profile, loginWithGoogle, logout, switchDemoRole, navigate } = useAgri();
  const [selectedRole, setSelectedRole] = useState<UserRole>('farmer');

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4]">
          Sign In & Role Access
        </h1>
        <p className="text-sm text-[#97A89E]">
          Authenticate with Google for persistent cloud records in Firestore, or switch instant role portals for live demonstration.
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-6">
        <div className="space-y-3">
          <div className="text-xs font-medium text-[#97A89E]">Select Account Role for Onboarding</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { role: 'farmer', label: 'Farmer' },
                { role: 'owner', label: 'Equipment Owner' },
                { role: 'operator', label: 'Operator' },
                { role: 'admin', label: 'Administrator' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.role}
                type="button"
                onClick={() => setSelectedRole(opt.role)}
                className={`px-3 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  selectedRole === opt.role
                    ? 'bg-[#A3E635] text-[#0B100E] border-[#A3E635]'
                    : 'bg-[#0B100E] text-[#97A89E] border-white/10 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {firebaseUser ? (
          <div className="p-4 rounded-xl bg-[#0B100E] border border-[#A3E635]/30 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-[#F3F7F4]">{firebaseUser.displayName || profile.displayName}</div>
              <div className="text-xs text-[#97A89E]">{firebaseUser.email} · Active Role: {profile.role}</div>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#F3F7F4] hover:border-red-400 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void loginWithGoogle(selectedRole)}
            className="w-full py-3 px-4 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold hover:bg-[#bef264] transition-colors cursor-pointer"
          >
            Continue with Google Account
          </button>
        )}

        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="text-xs font-medium text-[#97A89E]">
            Instant Role Workspace Switcher (Demo Evaluation)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => switchDemoRole('farmer')}
              className="p-3.5 rounded-xl bg-[#0B100E] border border-white/10 hover:border-[#A3E635]/50 text-left flex items-center gap-3 cursor-pointer"
            >
              <UserCheck className="w-5 h-5 text-[#A3E635]" />
              <div>
                <div className="text-xs font-semibold text-[#F3F7F4]">Enter Farmer Portal</div>
                <div className="text-xs text-[#7F9187]">Map land, book tractors, approve GPS bills</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => switchDemoRole('owner')}
              className="p-3.5 rounded-xl bg-[#0B100E] border border-white/10 hover:border-[#A3E635]/50 text-left flex items-center gap-3 cursor-pointer"
            >
              <Wrench className="w-5 h-5 text-[#A3E635]" />
              <div>
                <div className="text-xs font-semibold text-[#F3F7F4]">Enter Equipment Owner Portal</div>
                <div className="text-xs text-[#7F9187]">List machines, accept jobs, track maintenance</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => switchDemoRole('operator')}
              className="p-3.5 rounded-xl bg-[#0B100E] border border-white/10 hover:border-[#A3E635]/50 text-left flex items-center gap-3 cursor-pointer"
            >
              <Tractor className="w-5 h-5 text-[#A3E635]" />
              <div>
                <div className="text-xs font-semibold text-[#F3F7F4]">Enter Operator Portal</div>
                <div className="text-xs text-[#7F9187]">Start GPS runs, optimize farm routes, earn</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => switchDemoRole('admin')}
              className="p-3.5 rounded-xl bg-[#0B100E] border border-white/10 hover:border-[#A3E635]/50 text-left flex items-center gap-3 cursor-pointer"
            >
              <ShieldCheck className="w-5 h-5 text-[#A3E635]" />
              <div>
                <div className="text-xs font-semibold text-[#F3F7F4]">Enter Admin Console</div>
                <div className="text-xs text-[#7F9187]">Verify KYC, monitor boundary alerts & disputes</div>
              </div>
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 flex flex-wrap gap-4 text-xs text-[#97A89E]">
          <button type="button" onClick={() => navigate('register-farmer')} className="hover:text-[#A3E635] cursor-pointer">
            Farmer Registration Form
          </button>
          <button type="button" onClick={() => navigate('register-owner')} className="hover:text-[#A3E635] cursor-pointer">
            Equipment Owner Registration
          </button>
          <button type="button" onClick={() => navigate('register-operator')} className="hover:text-[#A3E635] cursor-pointer">
            Operator Verification Registration
          </button>
        </div>
      </div>
    </div>
  );
};

interface RoleRegistrationFormProps {
  role: 'farmer' | 'owner' | 'operator';
}

export const RoleRegistrationPage: React.FC<RoleRegistrationFormProps> = ({ role }) => {
  const { profile, registerProfile, navigate } = useAgri();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [phone, setPhone] = useState(profile.phone);
  const [village, setVillage] = useState(profile.village);
  const [district, setDistrict] = useState(profile.district);
  const [kycDocRef, setKycDocRef] = useState(profile.kycDocRef || 'KA-11-DL-20260018');
  const [saving, setSaving] = useState(false);

  const meta =
    role === 'farmer'
      ? {
          title: 'Farmer Registration',
          subtitle: 'Create your farmer profile to register land polygons and book verified field machinery.',
          nextRoute: 'farm-registration' as const,
          nextLabel: 'Save & Register Farm Land',
        }
      : role === 'owner'
        ? {
            title: 'Equipment Owner Registration',
            subtitle: 'Register as a fleet or tractor owner to list machinery, set per-acre/hourly pricing, and accept bookings.',
            nextRoute: 'owner-dashboard' as const,
            nextLabel: 'Save & Open Owner Dashboard',
          }
        : {
            title: 'Operator Registration & KYC',
            subtitle: 'Submit driving license and machinery certification details to receive GPS-tracked field assignments.',
            nextRoute: 'operator-dashboard' as const,
            nextLabel: 'Save & Open Operator Portal',
          };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await registerProfile({
        role,
        displayName,
        phone,
        village,
        district,
        kycDocRef: role === 'operator' || role === 'owner' ? kycDocRef : undefined,
      });
      navigate(meta.nextRoute);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <div className="text-xs font-medium text-[#A3E635] capitalize">{role} Onboarding</div>
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">{meta.title}</h1>
        <p className="text-sm text-[#97A89E] mt-1">{meta.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
        <label className="block text-xs text-[#97A89E]">
          Full Name / Fleet Name
          <input
            type="text"
            required
            minLength={2}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2.5 text-sm text-[#F3F7F4] focus:outline-none focus:border-[#A3E635]"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-xs text-[#97A89E]">
            Mobile Number
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2.5 text-sm text-[#F3F7F4] font-mono focus:outline-none focus:border-[#A3E635]"
            />
          </label>
          <label className="block text-xs text-[#97A89E]">
            Village / Hobli
            <input
              type="text"
              required
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2.5 text-sm text-[#F3F7F4] focus:outline-none focus:border-[#A3E635]"
            />
          </label>
        </div>

        <label className="block text-xs text-[#97A89E]">
          District / Taluk
          <input
            type="text"
            required
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2.5 text-sm text-[#F3F7F4] focus:outline-none focus:border-[#A3E635]"
          />
        </label>

        {(role === 'operator' || role === 'owner') && (
          <label className="block text-xs text-[#97A89E]">
            {role === 'operator'
              ? 'Tractor / Heavy Vehicle License & DGCA Drone ID'
              : 'RC Book / Machinery Registration Number'}
            <input
              type="text"
              required
              value={kycDocRef}
              onChange={(e) => setKycDocRef(e.target.value)}
              className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2.5 text-sm text-[#F3F7F4] font-mono focus:outline-none focus:border-[#A3E635]"
            />
          </label>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 px-4 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold hover:bg-[#bef264] transition-colors cursor-pointer"
        >
          {saving ? 'Saving Profile...' : meta.nextLabel}
        </button>
      </form>
    </div>
  );
};
