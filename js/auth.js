import { supabase } from './supabase.js';

export const STAFF_ROLES = ['admin', 'petugas'];

export async function loginStaff(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) return { ok: false, error: error.message };

  const authCheck = await getStaffSession();
  if (!authCheck.authorized) {
    await supabase.auth.signOut();
    return {
      ok: false,
      error: 'Akun ini tidak terdaftar sebagai admin atau petugas.',
    };
  }

  return { ok: true, session: authCheck.session, profile: authCheck.profile };
}

export async function logoutStaff(redirectTo = './login.html') {
  await supabase.auth.signOut();
  location.replace(redirectTo);
}

export async function getStaffSession() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session?.user) {
    return { authorized: false, session: null, profile: null };
  }

  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('id, nama_lengkap, role')
    .eq('id', session.user.id)
    .single();

  if (profErr || !profile || !STAFF_ROLES.includes(profile.role)) {
    return { authorized: false, session, profile: null };
  }

  return { authorized: true, session, profile };
}

/**
 * Pakai di halaman yang wajib login staf (misal index.html).
 * Jika belum login / bukan staf, otomatis lempar ke login.html.
 */
export async function requireStaffAuth({ redirectTo = './login.html' } = {}) {
  const state = await getStaffSession();
  if (!state.authorized) {
    const query = location.search || '';
    location.replace(`${redirectTo}${query}`);
    return null;
  }
  return state;
}

export function onAuthStateChanged(callback) {
  return supabase.auth.onAuthStateChange(async (_event, session) => {
    if (!session?.user) {
      callback({ authorized: false, session: null, profile: null });
      return;
    }
    const state = await getStaffSession();
    callback(state);
  });
}