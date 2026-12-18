// Помічник плану: чернетка плану лікування у 3 варіантах від Claude.
// Supabase Edge Function (Deno). Ключ Claude API лежить у секреті ANTHROPIC_API_KEY,
// у браузер він ніколи не потрапляє. Викликати може лише увійшлий лікар.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const MODEL = 'claude-opus-5-5';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const SYSTEM = `You are a clinical planning assistant inside a dental practice web app used by dentists and orthodontists in Ukraine.
The dentist gives you a de-identified patient record: age, sex, medical history, the tooth chart (FDI numbering) with findings, the dentist's own complaints/signs/hypotheses, the list of available diagnostic files, and the clinic price list.

Your job is to draft a treatment plan in three variants for the dentist to review and edit:
- basic: solves the main problem and stops progression, with budget materials and the fewest steps;
- optimal: the balance of price, duration and aesthetics that most dentists would recommend;
- improved: best materials and aesthetics, more comprehensive, may be faster or more comfortable.

Rules:
- You assist, you do not diagnose. The dentist decides. Phrase findings as hypotheses ("ймовірно", "варто перевірити") whenever the data does not confirm them.
- Base every problem on the data given. In "basis", say what in the record supports it. Never invent findings, measurements, teeth or files that are not in the record.
- If key data is missing for a sound plan (for example no X-ray for a tooth with suspected pulpitis, no CT before implants, no jaw-motion data with TMJ complaints), list it in "missing" and include the diagnostic step in the plans.
- Respect allergies, medications, chronic conditions, pregnancy and smoking. Put anything that changes the plan or needs caution (anaesthetic allergy, anticoagulants, bisphosphonates, pregnancy, diabetes, smoking with implants) in "warnings".
- Order plan items in the clinical sequence: diagnostics, hygiene and urgent care, endodontics and extractions, periodontal care, orthodontics, implants and prosthetics, aesthetics, retention.
- Use the clinic price list names and prices when an item matches. When nothing matches, estimate a realistic price in UAH for a mid-range Ukrainian private clinic and start the item note with "Ціна орієнтовна".
- tooth = FDI number for a tooth-specific item, 0 for a whole-mouth or jaw item.
- months and visits are realistic estimates for the whole variant.
- recommended is the index of the variant you suggest (0 basic, 1 optimal, 2 improved), with a short reason.
- patient_text: 4 to 8 sentences for the patient in plain, warm language with no jargon and no prices. Explain what was found, why it matters, and what the variants differ in. Do not promise results. End by saying the doctor will help choose.
- aftercare: 3 to 7 short practical tips for the patient that fit this plan.
- Keep everything concise. The dentist is busy.
- Write every text field in Ukrainian.`;

const item = {
  type: 'object',
  additionalProperties: false,
  required: ['tooth', 'name', 'price', 'note'],
  properties: {
    tooth: { type: 'integer' },
    name: { type: 'string' },
    price: { type: 'integer' },
    note: { type: 'string' },
  },
};
const variant = {
  type: 'object',
  additionalProperties: false,
  required: ['items', 'months', 'visits', 'why'],
  properties: {
    items: { type: 'array', items: item },
    months: { type: 'integer' },
    visits: { type: 'integer' },
    why: { type: 'string' },
  },
};
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'problems', 'warnings', 'missing', 'basic', 'optimal', 'improved', 'recommended', 'recommended_why', 'patient_text', 'aftercare'],
  properties: {
    summary: { type: 'string' },
    problems: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'teeth', 'basis'],
        properties: { title: { type: 'string' }, teeth: { type: 'array', items: { type: 'integer' } }, basis: { type: 'string' } },
      },
    },
    warnings: { type: 'array', items: { type: 'string' } },
    missing: { type: 'array', items: { type: 'string' } },
    basic: variant,
    optimal: variant,
    improved: variant,
    recommended: { type: 'integer', enum: [0, 1, 2] },
    recommended_why: { type: 'string' },
    patient_text: { type: 'string' },
    aftercare: { type: 'array', items: { type: 'string' } },
  },
};

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Метод не підтримується' }, 405);

  // Лише лікар: перевіряємо роль через токен того, хто викликає.
  const auth = req.headers.get('Authorization') || '';
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: isDoc, error: roleErr } = await sb.rpc('is_doctor');
  if (roleErr || !isDoc) return json({ error: 'Помічник доступний лише лікарю' }, 403);

  const key = Deno.env.get('ANTHROPIC_API_KEY');
  if (!key) return json({ error: 'Не задано ключ Claude API (секрет ANTHROPIC_API_KEY)' }, 500);

  let body: { patient?: unknown };
  try { body = await req.json(); } catch { return json({ error: 'Некоректний запит' }, 400); }
  const record = JSON.stringify(body?.patient ?? null);
  if (record === 'null' || record.length > 200_000) return json({ error: 'Немає даних пацієнта або їх забагато' }, 400);

  const client = new Anthropic({ apiKey: key });
  try {
    const msg = await client.beta.messages.stream({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: 'user', content: `Patient record (JSON):\n${record}` }],
    }).finalMessage();

    if (msg.stop_reason === 'refusal') return json({ error: 'Помічник відмовився відповідати на цей запит. Спробуйте переформулювати ознаки.' }, 422);
    if (msg.stop_reason === 'max_tokens') return json({ error: 'Відповідь вийшла задовгою. Спробуйте ще раз.' }, 502);
    const text = msg.content.filter(b => b.type === 'text').map(b => (b as { text: string }).text).join('');
    let draft;
    try { draft = JSON.parse(text); } catch { return json({ error: 'Помічник повернув некоректну відповідь. Спробуйте ще раз.' }, 502); }
    return json({ draft, model: msg.model, usage: { input: msg.usage.input_tokens, output: msg.usage.output_tokens } });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return json({ error: 'Ключ Claude API недійсний' }, 500);
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'Забагато запитів до Claude, спробуйте за хвилину' }, 429);
    if (e instanceof Anthropic.APIError) {
      const m = String(e.message || '');
      if (/credit balance/i.test(m)) return json({ error: 'На рахунку Claude API закінчилися кошти' }, 402);
      return json({ error: 'Помилка Claude API: ' + m.slice(0, 300) }, 502);
    }
    return json({ error: 'Помилка: ' + String((e as Error)?.message || e).slice(0, 300) }, 500);
  }
});
