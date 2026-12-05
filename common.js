const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dur = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// "hoje" no fuso da barbearia
const today = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Bahia' }));
const waNumber = n => { const d = String(n || '').replace(/\D/g, ''); return !d ? '' : d.length <= 11 ? '55' + d : d; };
const waLink = (n, text) => `https://wa.me/${waNumber(n)}?text=${encodeURIComponent(text)}`;
const db = CONFIG.SUPABASE_URL && window.supabase ? supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY) : null;
async function q(promise) { const { data, error } = await promise; if (error) throw error; return data; }
