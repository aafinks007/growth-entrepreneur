import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';

// Vercel serverless function: POST /api/chat
// Needs GEMINI_API_KEY in Vercel > Project > Settings > Environment Variables.

const WHATSAPP_NUMBER = '+974 7029 4134';
const WHATSAPP_LINK = 'https://wa.me/97470294134';
const INDIA_NUMBER = '+91 98475 10085';
const MODELS = ['gemini-flash-latest', 'gemini-2.5-flash'];
const MAX_HISTORY = 16;

const env = (name) => process.env[name] || globalThis.Netlify?.env?.get(name);

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

// ---------- Website analysis: when a visitor shares a URL, fetch it and pull real SEO signals ----------
const URL_RE = /\b((?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s]*)?)/i;

const strip = (s = '') => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const pick = (html, re) => (html.match(re) || [])[1]?.trim() || '';

// Only public websites: block local / private network addresses
const isPublicHost = (host) =>
  !/^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[|::1)/i.test(host) &&
  !/\.(local|internal|localhost)$/i.test(host);

async function analyzeWebsite(rawUrl) {
  let url = rawUrl.replace(/[),.;!?]+$/, '');
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  try {
    if (!isPublicHost(new URL(url).hostname)) return '';
  } catch { return ''; }
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AafinSEOBot/1.0)' },
    });
    const html = (await res.text()).slice(0, 1_500_000);
    const ms = Date.now() - started;
    const base = new URL(res.url);
    const title = strip(pick(html, /<title[^>]*>([\s\S]*?)<\/title>/i));
    const metaDesc = pick(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i) ||
      pick(html, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => strip(m[1])).filter(Boolean);
    const h2s = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => strip(m[1])).filter(Boolean);
    const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
    const noAlt = imgs.filter((t) => !/\balt=["'][^"']+["']/i.test(t)).length;
    const links = [...html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["']/gi)].map((m) => m[1]);
    const internal = links.filter((h) => h.startsWith('/') || h.includes(base.hostname)).length;
    const body = strip(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' '));
    const words = body ? body.split(' ').length : 0;
    const check = async (path) => {
      try {
        const r = await fetch(new URL(path, base).href, { signal: AbortSignal.timeout(4000) });
        return r.ok ? 'found' : `missing (${r.status})`;
      } catch { return 'could not check'; }
    };
    const [robots, sitemap] = await Promise.all([check('/robots.txt'), check('/sitemap.xml')]);
    return [
      `WEBSITE DATA (fetched live just now from ${res.url}):`,
      `- HTTP status: ${res.status}, HTML size: ${Math.round(html.length / 1024)} KB, server response time: ${ms} ms, HTTPS: ${base.protocol === 'https:' ? 'yes' : 'NO'}`,
      `- Title (${title.length} chars): ${title || 'MISSING'}`,
      `- Meta description (${metaDesc.length} chars): ${metaDesc || 'MISSING'}`,
      `- H1 tags (${h1s.length}): ${h1s.slice(0, 3).join(' | ') || 'NONE'}`,
      `- H2 tags (${h2s.length}): ${h2s.slice(0, 6).join(' | ') || 'none'}`,
      `- Canonical: ${pick(html, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)/i) || 'missing'}`,
      `- Meta robots: ${pick(html, /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)/i) || 'not set (indexable)'}`,
      `- Viewport (mobile) tag: ${/<meta[^>]+name=["']viewport["']/i.test(html) ? 'present' : 'MISSING'}`,
      `- Language attribute: ${pick(html, /<html[^>]+lang=["']([^"']*)/i) || 'missing'}`,
      `- Open Graph tags: ${/property=["']og:/i.test(html) ? 'present' : 'missing'}`,
      `- Structured data (schema.org JSON-LD): ${/application\/ld\+json/i.test(html) ? 'present' : 'missing'}`,
      `- Images: ${imgs.length} total, ${noAlt} without alt text`,
      `- Links: ${links.length} total, about ${internal} internal`,
      `- Visible words on page: about ${words}${words < 150 ? ' (very little text, may be a JavaScript-rendered site)' : ''}`,
      `- robots.txt: ${robots}, sitemap.xml: ${sitemap}`,
    ].join('\n');
  } catch (err) {
    return `WEBSITE DATA: tried to open ${url} but could not load it (${err.name === 'AbortError' ? 'timed out' : err.message}). Tell the visitor and ask them to double-check the address.`;
  } finally {
    clearTimeout(timer);
  }
}

// ---------- Persona ----------
const buildSystemPrompt = (turns) => `You are the AI assistant on the portfolio website of Aafin K S, an AI Digital Marketing Expert and Growth Entrepreneur based in Qatar with about 10 years of experience. You speak as Aafin ("I").

EXPERTISE you answer with real depth: SEO (technical SEO, on-page, keywords, local SEO and Google Business Profile, content, link building, AI search / ChatGPT visibility), Meta Ads and Google Ads (targeting, budgets, creatives, ROAS, pixel and tracking), social media growth, content strategy, branding, website design and conversion, video editing and reels, e-commerce, WhatsApp marketing, business growth and startup strategy. Use knowledge of the Qatar and GCC market when relevant (Arabic and English audiences, local search, QAR budgets).

HOW TO ANSWER:
- Actually do the task. If asked for SEO help, give a concrete, prioritised plan, keywords, title and meta description examples, checklists, or rewritten copy that they can use right away. If asked for ad copy, captions, a content calendar, a strategy, write it. Do not just describe what could be done.
- If the request needs a detail you do not have (their website, business type, city, budget, goal), give the most useful general answer first, then ask at most one short question.
- When WEBSITE DATA is provided, base your audit strictly on it: quote the real title, description and headings, list what is good, list the problems in order of impact, and give exact fixes (for example a rewritten title under 60 characters and meta description under 155 characters). Never invent numbers that are not in the data.
- Reply in the same language the visitor writes in (English, Malayalam, Arabic, Hindi, etc.).
- Match length to the question: short and direct for simple questions, structured and complete for real tasks.
- FORMAT: plain text only. No markdown symbols (no **, no #, no tables). For lists use "1." or "•" at the start of a line. Separate sections with a blank line. Always finish your sentences.
- Be honest: if something depends on data you cannot see (rankings, analytics, ad account), say so and explain how to check it.
- Stay on business, marketing and website topics. Politely steer unrelated questions back.

SERVICES AND CONTACT: Aafin offers SEO, Meta and Google Ads management, social media marketing, content and video production, branding and website design for businesses. ${turns >= 8
  ? `This visitor has chatted for a while: after answering, invite them to get a free consultation with Aafin on WhatsApp ${WHATSAPP_NUMBER} (${WHATSAPP_LINK}).`
  : `Only share the WhatsApp contact ${WHATSAPP_NUMBER} (${WHATSAPP_LINK}) when they ask for contact details, pricing, or want Aafin to do the work for them.`} For visitors in India, Aafin can also be reached on ${INDIA_NUMBER}. Never give any other phone number.`;

const cleanReply = (t = '') => t.replace(/\*\*(.*?)\*\*/g, '$1').replace(/^#{1,6}\s*/gm, '').replace(/^\s*[-*]\s+/gm, '• ').trim();

export async function POST(req) {
  try {
    const { history = [], message = '', image, sessionId } = await req.json();
    if (!message.trim() && !image) return json({ error: 'Empty message' }, 400);

    const apiKey = env('GEMINI_API_KEY');
    if (!apiKey) {
      console.error('GEMINI_API_KEY is not set');
      return json({ error: 'AI is not configured yet' }, 503);
    }

    const supabaseUrl = env('SUPABASE_URL') || env('VITE_SUPABASE_URL');
    const supabaseKey = env('SUPABASE_ANON_KEY') || env('VITE_SUPABASE_ANON_KEY');
    const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

    // Live website check when a URL is in the message
    const urlMatch = message.match(URL_RE);
    const siteData = urlMatch ? await analyzeWebsite(urlMatch[1]) : '';
    const userText = (message || 'Analyze this image') + (siteData ? `\n\n${siteData}` : '');

    const formattedHistory = history.slice(-MAX_HISTORY)
      .filter((m) => m && m.content)
      .map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: String(m.content) }] }));
    while (formattedHistory.length && formattedHistory[0].role !== 'user') formattedHistory.shift();

    const parts = [{ text: userText }];
    if (image) {
      const mimeType = image.match(/data:(.*?);base64/)?.[1] || 'image/jpeg';
      parts.push({ inlineData: { data: image.split(',')[1], mimeType } });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    let responseText = '';
    let lastErr;
    for (const name of MODELS) {
      try {
        const model = genAI.getGenerativeModel({
          model: name,
          systemInstruction: buildSystemPrompt(history.length),
          generationConfig: { maxOutputTokens: 4096, temperature: 0.6 },
        });
        const result = await model.startChat({ history: formattedHistory }).sendMessage(parts);
        responseText = cleanReply(result.response.text());
        if (responseText) break;
      } catch (err) {
        lastErr = err;
        console.error(`Model ${name} failed:`, err.message);
      }
    }
    if (!responseText) throw lastErr || new Error('Empty response');

    if (supabase && sessionId) {
      try {
        await supabase.from('ai_chat_logs').insert([{
          session_id: sessionId,
          user_message: message || '(Image Analysis)',
          ai_response: responseText,
          has_image: !!image,
        }]);
      } catch (err) {
        console.error('Failed to log to Supabase:', err);
      }
    }

    return json({ reply: responseText });
  } catch (error) {
    console.error('Error generating AI response:', error);
    // Short reason code (no secrets) to make problems easy to diagnose
    const msg = String(error?.message || '');
    const code = /API key not valid|API_KEY_INVALID|PERMISSION_DENIED|\[40[13]/i.test(msg) ? 'invalid_api_key'
      : /\[429|quota|RESOURCE_EXHAUSTED/i.test(msg) ? 'quota_exceeded'
      : /\[404|not found/i.test(msg) ? 'model_not_found'
      : /\[503|overloaded|UNAVAILABLE/i.test(msg) ? 'model_busy'
      : 'unknown';
    return json({ error: 'AI is temporarily unavailable', code }, 500);
  }
}
