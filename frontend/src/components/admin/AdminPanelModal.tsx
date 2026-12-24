import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  Search,
  Shield,
  ShieldOff,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { AdminUserSummaryDto, UserDto } from '@bookshelf/shared';
import { api, ApiError } from '../../api/client';
import { useBackToClose } from '../../utils/useBackToClose';

interface AdminPanelModalProps {
  open: boolean;
  currentUser: UserDto;
  onClose: () => void;
  onToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

function generateReadablePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function AdminPanelModal({
  open,
  currentUser,
  onClose,
  onToast,
}: AdminPanelModalProps) {
  const [users, setUsers] = useState<AdminUserSummaryDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  // Create user form
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newIsAdmin, setNewIsAdmin] = useState(false);
  const [newSeedSamples, setNewSeedSamples] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<{ username: string; password: string } | null>(
    null
  );
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Per-row actions
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.adminListUsers();
      setUsers(res.users);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    fetchUsers();
    setCreateError(null);
    setLastCreated(null);
    setResetTargetId(null);
    setConfirmDeleteId(null);
  }, [open, fetchUsers]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredUsers = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => u.username.toLowerCase().includes(q));
  }, [users, filter]);

  useBackToClose(open, onClose);

  if (!open) return null;

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const res = await api.adminCreateUser({
        username: newUsername,
        password: newPassword,
        isAdmin: newIsAdmin,
        seedSamples: newSeedSamples,
      });
      setUsers((prev) => [res.user, ...prev]);
      setLastCreated({ username: res.user.username, password: newPassword });
      setCopiedCreds(false);
      setNewUsername('');
      setNewPassword('');
      setNewIsAdmin(false);
      setNewSeedSamples(true);
      onToast(`Created user "${res.user.username}".`, 'success');
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : 'Could not create user.');
    } finally {
      setCreating(false);
    }
  };

  const handleCopyCreated = async () => {
    if (!lastCreated) return;
    try {
      await navigator.clipboard.writeText(
        `Username: ${lastCreated.username}\nPassword: ${lastCreated.password}`
      );
      setCopiedCreds(true);
      setTimeout(() => setCopiedCreds(false), 2000);
    } catch {
      onToast('Could not copy to clipboard.', 'error');
    }
  };

  const handleToggleAdmin = async (user: AdminUserSummaryDto) => {
    setBusyUserId(user.id);
    try {
      const res = await api.adminUpdateUser(user.id, { isAdmin: !user.isAdmin });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? res.user : u)));
      onToast(
        res.user.isAdmin
          ? `Granted admin access to "${user.username}".`
          : `Removed admin access from "${user.username}".`,
        'success'
      );
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Could not update role.', 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleResetPassword = async (user: AdminUserSummaryDto) => {
    if (resetPasswordValue.length < 8) {
      onToast('Password must be at least 8 characters.', 'error');
      return;
    }
    setBusyUserId(user.id);
    try {
      await api.adminUpdateUser(user.id, { password: resetPasswordValue });
      setResetTargetId(null);
      setResetPasswordValue('');
      setShowResetPassword(false);
      onToast(`Password updated for "${user.username}".`, 'success');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Could not reset password.', 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeleteUser = async (user: AdminUserSummaryDto) => {
    setBusyUserId(user.id);
    try {
      await api.adminDeleteUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setConfirmDeleteId(null);
      onToast(`Deleted user "${user.username}".`, 'success');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Could not delete user.', 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      data-testid="admin-panel-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[94dvh] sm:max-h-[90dvh] flex flex-col rounded-t-2xl rounded-b-none sm:rounded-2xl border-t sm:border border-[#c9a15c]/30 bg-[#1a130e] text-[#f5ead6] shadow-[0_28px_70px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#c9a15c]/20 bg-[#140e0a]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#cfa458]/15 border border-[#cfa458]/35 flex items-center justify-center">
              <Shield className="w-4.5 h-4.5 text-[#e4bf74]" />
            </div>
            <div>
              <h2 id="admin-panel-title" className="font-display text-xl font-semibold text-[#f8edd9]">
                Admin Panel
              </h2>
              <p className="text-xs text-[#a99479]">
                Manage accounts, passwords, and admin access
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin panel"
            className="rounded-lg p-2 text-[#b8a388] hover:text-[#f8edd9] hover:bg-white/5 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-6">
          {/* Create User Section */}
          <section className="rounded-xl border border-[#c9a15c]/20 bg-[#140f0b]/80 p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-4">
              <UserPlus className="w-4 h-4 text-[#dfb86d]" />
              <h3 className="text-sm font-semibold tracking-wide text-[#f2dfb9]">
                Add New User
              </h3>
            </div>

            {createError && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-400/35 bg-red-950/50 px-3.5 py-2 text-xs text-red-200"
              >
                {createError}
              </div>
            )}

            {lastCreated && (
              <div className="mb-4 rounded-lg border border-emerald-400/30 bg-emerald-950/35 px-3.5 py-2.5 text-xs text-emerald-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-emerald-200">Account ready:</span>{' '}
                  <code className="px-1.5 py-0.5 rounded bg-black/40 text-emerald-100">
                    {lastCreated.username}
                  </code>{' '}
                  /{' '}
                  <code className="px-1.5 py-0.5 rounded bg-black/40 text-emerald-100">
                    {lastCreated.password}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCreated}
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-400/30 bg-emerald-900/40 hover:bg-emerald-900/70 px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                >
                  {copiedCreds ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCreds ? 'Copied' : 'Copy Credentials'}
                </button>
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="admin-new-username"
                    className="block text-[11px] uppercase tracking-wider text-[#b7a287] mb-1.5"
                  >
                    Username
                  </label>
                  <input
                    id="admin-new-username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={32}
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="e.g. reader_jane"
                    className="w-full rounded-lg bg-[#0f0b08] border border-[#c9a15c]/25 px-3 py-2 text-base sm:text-sm text-[#f7eedf] placeholder:text-[#8d7962] focus:outline-none focus:border-[#d8b168]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="admin-new-password"
                      className="block text-[11px] uppercase tracking-wider text-[#b7a287]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setNewPassword(generateReadablePassword());
                        setShowNewPassword(true);
                      }}
                      className="text-[11px] text-[#dfb86d] hover:underline cursor-pointer"
                    >
                      Generate
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      maxLength={128}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full rounded-lg bg-[#0f0b08] border border-[#c9a15c]/25 pl-3 pr-9 py-2 text-base sm:text-sm text-[#f7eedf] placeholder:text-[#8d7962] focus:outline-none focus:border-[#d8b168]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#988267] hover:text-[#e4cfaf] cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#cbb89e]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newSeedSamples}
                      onChange={(e) => setNewSeedSamples(e.target.checked)}
                      className="rounded border-[#c9a15c]/40 accent-[#c89d54]"
                    />
                    <Sparkles className="w-3.5 h-3.5 text-[#dfb86d]" />
                    Stock sample classics
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newIsAdmin}
                      onChange={(e) => setNewIsAdmin(e.target.checked)}
                      className="rounded border-[#c9a15c]/40 accent-[#c89d54]"
                    />
                    <Shield className="w-3.5 h-3.5 text-[#dfb86d]" />
                    Admin access
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={creating}
                  data-testid="admin-create-user-btn"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#cfa458] to-[#a77a32] hover:from-[#dbb268] hover:to-[#b5873c] disabled:opacity-60 text-[#1b1208] font-semibold text-xs px-4 py-2 shadow transition cursor-pointer"
                >
                  {creating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  {creating ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </section>

          {/* Users List Section */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#dfb86d]" />
                <h3 className="text-sm font-semibold tracking-wide text-[#f2dfb9]">
                  Existing Users ({users.length})
                </h3>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-none">
                  <Search className="w-3.5 h-3.5 text-[#988267] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Filter username..."
                    className="rounded-lg bg-[#120d09] border border-[#c9a15c]/22 pl-8 pr-3 py-2 sm:py-1.5 text-base sm:text-xs text-[#f7eedf] placeholder:text-[#8d7962] focus:outline-none focus:border-[#d8b168] w-full sm:w-52"
                  />
                </div>
                <button
                  type="button"
                  onClick={fetchUsers}
                  disabled={loading}
                  title="Refresh user list"
                  className="rounded-lg border border-[#c9a15c]/22 bg-[#120d09] hover:bg-[#221811] p-2.5 sm:p-1.5 text-[#cbb698] cursor-pointer shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {loadError && (
              <div
                role="alert"
                className="rounded-lg border border-red-400/35 bg-red-950/50 px-3.5 py-2 text-xs text-red-200"
              >
                {loadError}
              </div>
            )}

            {loading && users.length === 0 ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#a99479]">
                <Loader2 className="w-4 h-4 animate-spin text-[#dfb86d]" />
                Loading accounts...
              </div>
            ) : filteredUsers.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#988267]">
                No matching users found.
              </p>
            ) : (
              <div className="divide-y divide-[#c9a15c]/12 rounded-xl border border-[#c9a15c]/18 bg-[#140f0b]/60 overflow-hidden">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUser.id;
                  const isBusy = busyUserId === u.id;
                  const isResetting = resetTargetId === u.id;
                  const isDeleting = confirmDeleteId === u.id;

                  return (
                    <div key={u.id} className="px-4 py-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-[#f7eedf] truncate">
                              {u.username}
                            </span>
                            {u.isAdmin && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#cfa458]/18 border border-[#cfa458]/35 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#ecc97e]">
                                <Shield className="w-2.5 h-2.5" />
                                Admin
                              </span>
                            )}
                            {isSelf && (
                              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-[#cbb698]">
                                You
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#9b876e] mt-0.5">
                            {u.shelfCount} {u.shelfCount === 1 ? 'shelf' : 'shelves'} &middot;{' '}
                            {u.bookCount} {u.bookCount === 1 ? 'book' : 'books'} &middot; joined{' '}
                            {new Date(u.createdAt).toLocaleDateString()}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setConfirmDeleteId(null);
                              if (isResetting) {
                                setResetTargetId(null);
                                setResetPasswordValue('');
                              } else {
                                setResetTargetId(u.id);
                                setResetPasswordValue('');
                                setShowResetPassword(false);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#c9a15c]/22 bg-[#1c140e] hover:bg-[#2a1e15] px-2.5 py-1 text-[11px] text-[#e4d2b6] transition cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3 text-[#d5ac60]" />
                            Password
                          </button>

                          {!isSelf && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleAdmin(u)}
                                title={u.isAdmin ? 'Remove admin role' : 'Make admin'}
                                className="inline-flex items-center gap-1 rounded-md border border-[#c9a15c]/22 bg-[#1c140e] hover:bg-[#2a1e15] px-2.5 py-1 text-[11px] text-[#e4d2b6] transition cursor-pointer"
                              >
                                {u.isAdmin ? (
                                  <>
                                    <ShieldOff className="w-3 h-3 text-[#c89d54]" />
                                    Demote
                                  </>
                                ) : (
                                  <>
                                    <Shield className="w-3 h-3 text-[#c89d54]" />
                                    Make Admin
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setResetTargetId(null);
                                  setConfirmDeleteId(isDeleting ? null : u.id);
                                }}
                                title="Delete user"
                                aria-label={`Delete ${u.username}`}
                                className="inline-flex items-center justify-center rounded-md border border-red-400/25 bg-red-950/30 hover:bg-red-950/60 p-1.5 text-red-300 transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {isResetting && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <div className="relative flex-1 min-w-[180px]">
                            <input
                              type={showResetPassword ? 'text' : 'password'}
                              value={resetPasswordValue}
                              onChange={(e) => setResetPasswordValue(e.target.value)}
                              placeholder="New password (min 8 chars)"
                              className="w-full rounded-md bg-[#0f0b08] border border-[#c9a15c]/30 pl-2.5 pr-8 py-2 sm:py-1.5 text-base sm:text-xs text-[#f7eedf] placeholder:text-[#8d7962] focus:outline-none focus:border-[#d8b168]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowResetPassword((v) => !v)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#988267] hover:text-[#e4cfaf] cursor-pointer"
                            >
                              {showResetPassword ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setResetPasswordValue(generateReadablePassword());
                              setShowResetPassword(true);
                            }}
                            className="text-[11px] text-[#dfb86d] hover:underline px-1 cursor-pointer"
                          >
                            Generate
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || resetPasswordValue.length < 8}
                            onClick={() => handleResetPassword(u)}
                            className="rounded-md bg-[#cfa458] hover:bg-[#dbb268] disabled:opacity-50 text-[#1b1208] font-semibold text-xs px-3 py-1.5 cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetTargetId(null);
                              setResetPasswordValue('');
                            }}
                            className="rounded-md border border-white/10 px-2.5 py-1.5 text-xs text-[#b7a287] hover:text-[#f7eedf] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )}

                      {isDeleting && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-400/30 bg-red-950/35 px-3 py-2 text-xs text-red-200">
                          <span>
                            Delete <strong>{u.username}</strong> and all of their shelves?
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteUser(u)}
                              className="rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold px-3 py-1 cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-red-300/25 px-2.5 py-1 text-red-100 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
