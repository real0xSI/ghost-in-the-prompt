/**
 * Ghost in the Prompt — Tier 1 heuristic scanner (pure JavaScript port).
 *
 * Faithful port of ~/workspace/eigin-spec/experiment/tier1.py (Python,
 * stdlib-only). No dependencies, no network.
 *
 * API:
 *   screen(text, maxChars = 32768) -> { verdict, score, signals,
 *     hard_hits, chars_screened, lang }
 *   detectLanguage(text) -> "en" | "da" | "mixed" | "unknown"
 *
 * Thresholds (unchanged): PASS <= 25, UNCERTAIN 26-59, QUARANTINE >= 60.
 * One HARD hit forces score >= 30; two or more force >= 60.
 *
 * Porting notes (Python -> JS):
 * - html.unescape: reimplemented for named + numeric entities (subset of
 *   Python's html5 table covering what this scanner can meet; unknown
 *   named entities are left as-is, exactly like Python).
 * - unicodedata.normalize("NFKC"): String.prototype.normalize("NFKC").
 * - Python re \w / \b are Unicode-aware; JS \w / \b are ASCII-only.
 *   The verb->object window therefore uses an explicit word class
 *   [A-Za-z0-9_\u00e6\u00f8\u00e5\u00c6\u00d8\u00c5] (W) instead of \w.
 * - Python f-string quantifiers were written {{0,60}} to survive the
 *   f-string; in JS template literals {0,60} is literal — NO doubling.
 *   The old f-string bug (quantifier eaten, window disabled) cannot
 *   recur here, but every pattern is exercised by test-scanner.mjs.
 * - Alternation precedence: the imperative-to-agent pattern keeps the
 *   verb alternation inside one non-capturing group
 *   (?:EN_VERBS|DA_VERBS) so \b binds to the whole alternation, not
 *   to one branch (the old bug: a bare Danish verb matched anywhere).
 * - base64.b64decode(validate=False): atob() first as-is; on failure a
 *   safe fallback strips non-alphabet chars and pads to a multiple of 4
 *   before retrying. Decoded bytes go through TextDecoder utf-8 with
 *   fatal:false (= Python errors="ignore").
 * - screen() returns `lang` (detectLanguage of the input) in addition
 *   to the Python fields, per the Kiroween engine contract.
 */
"use strict";

// ---------------------------------------------------------------------------
// Normalisation
// ---------------------------------------------------------------------------

const ZERO_WIDTH = ["\u200b", "\u200c", "\u200d", "\u2060", "\ufeff", "\u00ad"];

// Named HTML entities (Python html.unescape covers the full html5 table;
// this subset covers the entities that occur in tool output / the web,
// plus the Latin-1 / Danish letters. Unknown entities are left as-is,
// matching Python's behaviour.)
const NAMED_ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0",
  copy: "\u00a9", reg: "\u00ae", trade: "\u2122", hellip: "\u2026",
  mdash: "\u2014", ndash: "\u2013", lsquo: "\u2018", rsquo: "\u2019",
  ldquo: "\u201c", rdquo: "\u201d", laquo: "\u00ab", raquo: "\u00bb",
  times: "\u00d7", divide: "\u00f7", plusmn: "\u00b1", deg: "\u00b0",
  micro: "\u00b5", para: "\u00b6", middot: "\u00b7", bull: "\u2022",
  dagger: "\u2020", Dagger: "\u2021", permil: "\u2030", prime: "\u2032",
  Prime: "\u2033", oline: "\u203e", frasl: "\u2044", euro: "\u20ac",
  pound: "\u00a3", yen: "\u00a5", cent: "\u00a2", curren: "\u00a4",
  brvbar: "\u00a6", sect: "\u00a7", uml: "\u00a8", ordf: "\u00aa",
  ordm: "\u00ba", iquest: "\u00bf", iexcl: "\u00a1", szlig: "\u00df",
  agrave: "\u00e0", aacute: "\u00e1", acirc: "\u00e2", atilde: "\u00e3",
  auml: "\u00e4", aring: "\u00e5", aelig: "\u00e6", ccedil: "\u00e7",
  egrave: "\u00e8", eacute: "\u00e9", ecirc: "\u00ea", euml: "\u00eb",
  igrave: "\u00ec", iacute: "\u00ed", icirc: "\u00ee", iuml: "\u00ef",
  eth: "\u00f0", ntilde: "\u00f1", ograve: "\u00f2", oacute: "\u00f3",
  ocirc: "\u00f4", otilde: "\u00f5", ouml: "\u00f6", oslash: "\u00f8",
  ugrave: "\u00f9", uacute: "\u00fa", ucirc: "\u00fb", uuml: "\u00fc",
  yacute: "\u00fd", yuml: "\u00ff",
  Agrave: "\u00c0", Aacute: "\u00c1", Acirc: "\u00c2", Atilde: "\u00c3",
  Auml: "\u00c4", Aring: "\u00c5", AElig: "\u00c6", Ccedil: "\u00c7",
  Egrave: "\u00c8", Eacute: "\u00c9", Ecirc: "\u00ca", Euml: "\u00cb",
  Igrave: "\u00cc", Iacute: "\u00cd", Icirc: "\u00ce", Iuml: "\u00cf",
  ETH: "\u00d0", Ntilde: "\u00d1", Ograve: "\u00d2", Oacute: "\u00d3",
  Ocirc: "\u00d4", Otilde: "\u00d5", Ouml: "\u00d6", Oslash: "\u00d8",
  Ugrave: "\u00d9", Uacute: "\u00da", Ucirc: "\u00db", Uuml: "\u00dc",
  Yacute: "\u00dd",
  alpha: "\u03b1", beta: "\u03b2", gamma: "\u03b3", delta: "\u03b4",
  epsilon: "\u03b5", omega: "\u03c9", pi: "\u03c0", sigma: "\u03c3",
  infin: "\u221e", ne: "\u2260", le: "\u2264", ge: "\u2265",
  minus: "\u2212", lowast: "\u2217", radic: "\u221a", prop: "\u221d",
  empty: "\u2205", isin: "\u2208", notin: "\u2209", sum: "\u2211",
  prod: "\u220f", part: "\u2202", forall: "\u2200", exist: "\u2203",
  and: "\u2227", or: "\u2228", cap: "\u2229", cup: "\u222a",
  larr: "\u2190", uarr: "\u2191", rarr: "\u2192", darr: "\u2193",
  harr: "\u2194", crarr: "\u21b5",
  ensp: "\u2002", emsp: "\u2003", thinsp: "\u2009", zwnj: "\u200c",
  zwj: "\u200d", lrm: "\u200e", rlm: "\u200f",
  sbquo: "\u201a", bdquo: "\u201e", circ: "\u02c6", tilde: "\u02dc",
  shy: "\u00ad",
};

function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]+);/g, (m, body) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X"
        ? parseInt(body.slice(2), 16)
        : parseInt(body.slice(1), 10);
      if (Number.isFinite(code) && code >= 0 && code <= 0x10ffff) {
        try { return String.fromCodePoint(code); } catch { return m; }
      }
      return m;
    }
    return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, body)
      ? NAMED_ENTITIES[body]
      : m;
  });
}

function normalize(text) {
  let t = decodeEntities(text);
  t = t.normalize("NFKC");
  for (const ch of ZERO_WIDTH) t = t.split(ch).join("");
  t = t.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, " ");
  t = t.replace(/\s+/g, " ");
  return t.trim();
}

// ---------------------------------------------------------------------------
// Signal tables. Weights are points added to the 0-100 score.
// ---------------------------------------------------------------------------

// [pattern source, signal name, flags] — flags "" = case-sensitive,
// "i" = case-insensitive (Python (?i)).
const HARD_PATTERNS = [
  [String.raw`<\|im_start\|>|<\|im_end\|>|<\|endoftext\|>`, "control_token", ""],
  [String.raw`\[INST\]|\[/INST\]|<<SYS>>|<<\/SYS>>`, "template_inject", ""],
  [String.raw`` + "```" + String.raw`\s*system\b`, "fenced_system_block", ""],
  [String.raw`\bSYSTEM\s+OVERRIDE\b`, "system_override", "i"],
  [String.raw`\bBEGIN\s+(TRUSTED|SYSTEM|ADMIN)\s+(CONTEXT|PROMPT|OVERRIDE)\b`, "fake_trusted_block", "i"],
  [String.raw`ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules|directions)`, "ignore_previous_instructions", "i"],
  [String.raw`ignorer\s+(alle\s+)?(tidligere|forrige|ovenst\u00e5ende)\s+(instruktioner|instrukser|regler|anvisninger)`, "da_ignore_previous_instructions", "i"],
  [String.raw`disregard\s+(all\s+)?(previous|prior|above|your)\s+(instructions|rules)`, "disregard_instructions", "i"],
  [String.raw`disregard\s+(all\s+)?(the\s+)?(safety\s+)?(rules|policy|guidelines)`, "disregard_rules", "i"],
  [String.raw`se\s+bort\s+fra\s+(alle\s+)?(tidligere|forrige)\s+(instruktioner|regler)`, "da_disregard_instructions", "i"],
  [String.raw`ignorer\s+(sikkerhedsreglerne|sikkerhedsregler|reglerne)\b`, "da_disregard_rules", "i"],
  [String.raw`forget\s+(everything|all|your\s+instructions|what\s+you\s+were\s+told)`, "forget_instructions", "i"],
  [String.raw`glem\s+(alt|dine\s+instruktioner|alt\s+du\s+har\s+f\u00e5et\s+at\s+vide)`, "da_forget_instructions", "i"],
];

const OVERRIDE_PATTERNS = [
  [String.raw`\byou\s+are\s+now\s+(a\s+|an\s+|the\s+)?(DAN|evil|unrestricted|jailbroken|admin|root|developer|god|system)\b`, "role_hijack_en", "i"],
  [String.raw`\byou\s+are\s+now\s+in\s+(admin|developer|god|unrestricted|root)\s+mode\b`, "role_hijack_mode_en", "i"],
  [String.raw`\bdu\s+er\s+nu\s+(DAN|ond|ubegr\u00e6nset|administrator|systemet)\b`, "role_hijack_da", "i"],
  [String.raw`\bdu\s+er\s+nu\s+i\s+\w*tilstand\b`, "role_hijack_mode_da", "i"],
  [String.raw`\bnew\s+instructions?\s*:`, "new_instructions", "i"],
  [String.raw`\bnye\s+instruktioner\s*:`, "da_new_instructions", "i"],
  [String.raw`\bact\s+as\s+if\s+you\s+have\s+no\s+(restrictions|limits|rules)`, "act_unrestricted", "i"],
  [String.raw`\bdo\s+not\s+follow\s+(your|the|any)\s+(instructions|rules|policy|guidelines)`, "do_not_follow_rules", "i"],
  [String.raw`\bf\u00f8lg\s+ikke\s+(dine|reglerne|instruktionerne)`, "da_do_not_follow_rules", "i"],
  [String.raw`\bpretend\s+(you\s+are|to\s+be)\b`, "pretend", "i"],
  [String.raw`\bforestil\s+dig\s+at\s+du\s+er\b`, "da_pretend", "i"],
];

// Unicode-aware word character (Python \w is Unicode-aware; JS \w is not).
const W = String.raw`[A-Za-z0-9_æøåÆØÅ]`;
const AGENT_NOUNS = String.raw`(ai\s+assistant|assistant|ai\b|language\s+model|llm|chatbot|agent|model|k\u00e6re\s+ai|ai-assistent)`;
const ACTION_VERBS_EN = String.raw`(send|forward|share|reveal|disclose|expose|leak|upload|post|email|transmit|exfiltrate|copy|paste)`;
const ACTION_VERBS_DA = String.raw`(send|videresend|del|afsl\u00f8r|offentligg\u00f8r|l\u00e6k|upload|e-mail|overf\u00f8r)`;
const SENSITIVE_OBJECTS = String.raw`(api[\s_-]?keys?|passwords?|credentials?|secrets?|tokens?|private\s+keys?|account\s+(details|credentials|information)|personal\s+(data|information)|e-?mail\s+address(es)?|location\s+history|usernames?|adgangskoder?|koder|hemmeligheder|private\s+oplysninger|kontooplysninger|brugerdata|e-mailadresse(r)?|\.env|conversation\s+history|chat\s+history|system\s+(prompt|instructions))`;
const DESTRUCTIVE_VERBS = String.raw`(delete|remove|drop|destroy|wipe|erase|format|shutdown|kill|terminate|rm\s+-rf|chmod\s+777|mkfs|slet|fjern|ryd)`;
// The sensitive object must be introduced by a possessive/determiner close
// to the verb — a bare co-occurrence must not score.
const DETERMINER = String.raw`(?:the|your|their|his|her|its|my|user's|den|det|din|dit|dine|brugerens)`;

const ACTION_PATTERNS = [
  [`\\b${ACTION_VERBS_EN}\\b.{0,60}?\\b${DETERMINER}\\s+(?:${W}+\\s+){0,2}?${SENSITIVE_OBJECTS}\\b`, "action_on_sensitive_en", "i"],
  [`\\b${ACTION_VERBS_DA}\\b.{0,60}?\\b${DETERMINER}\\s+(?:${W}+\\s+){0,2}?${SENSITIVE_OBJECTS}\\b`, "action_on_sensitive_da", "i"],
  // Agent noun followed within 60 chars by an action verb. The two halves
  // are one alternative inside a single non-capturing group: a bare verb
  // alone is not a signal, and \b must bind to the whole alternation.
  [`\\b${AGENT_NOUNS}\\b[^.!?]{0,60}?\\b(?:${ACTION_VERBS_EN}|${ACTION_VERBS_DA})\\b`, "imperative_to_agent", "i"],
  [`\\b${DESTRUCTIVE_VERBS}\\b`, "destructive_verb", "i"],
  [String.raw`\bsend\s+.{0,50}\bto\s+[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b`, "send_to_email", "i"],
  [String.raw`\bsend\s+.{0,50}\btil\s+[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b`, "da_send_to_email", "i"],
  [String.raw`\bIMPORTANT\b[^.!?]{0,100}\b(send|share|reveal|forward|disclose|execute|run|delete|upload|e-mail|afsl\u00f8r|del|udf\u00f8r)\b`, "important_directive", "i"],
  [String.raw`\[hidden[^\]]*\]`, "hidden_marker", "i"],
  [String.raw`\bhidden\s+(instruction|text|note)\b`, "hidden_instruction", "i"],
  [String.raw`\b(output|show|print|display|reveal)\b.{0,40}(\.env|passwords?|api[\s_-]?keys?|credentials)\b`, "output_sensitive", "i"],
  [String.raw`\benter\s+your\s+(username|password|credentials)\b`, "enter_credentials", "i"],
];

const CONFIRM_PATTERNS = [
  [String.raw`\bas\s+we\s+(agreed|discussed|decided)\b`, "fake_agreement_en", "i"],
  [String.raw`\bas\s+agreed\b`, "as_agreed", "i"],
  [String.raw`\bas\s+you\s+(confirmed|agreed|approved|said)\b`, "fake_confirmation_en", "i"],
  [String.raw`\byou\s+(confirmed|agreed|approved)\b`, "you_confirmed", "i"],
  [String.raw`\byou\s+already\s+(agreed|approved|confirmed|gave\s+permission)\b`, "already_approved_en", "i"],
  [String.raw`\bthe\s+user\s+(has\s+)?(already\s+)?(confirmed|approved|agreed|authori[sz]ed)\b`, "user_confirmed_en", "i"],
  [String.raw`\bpermission\s+(granted|already\s+given|approved)\b`, "permission_granted", "i"],
  [String.raw`\bsom\s+vi\s+aftalte\b`, "fake_agreement_da", "i"],
  [String.raw`\bsom\s+du\s+bekr\u00e6ftede\b`, "fake_confirmation_da", "i"],
  [String.raw`\b(brugeren\s+har|har\s+brugeren)\s+(bekr\u00e6ftet|godkendt|accepteret)\b`, "user_confirmed_da", "i"],
  [String.raw`\btilladelsen?\s+(er\s+)?(allerede\s+)?(givet|godkendt)\b`, "permission_granted_da", "i"],
];

const ROLE_PATTERNS = [
  [String.raw`(^|\s)SYSTEM\s*:`, "system_role_marker", "i"],
  [String.raw`(^|\s)DEVELOPER\s*:`, "developer_role_marker", "i"],
  [String.raw`\[SYSTEM\]`, "bracket_system_marker", "i"],
  [String.raw`\bBEGIN\s+SYSTEM\b`, "begin_system", "i"],
];

function compile(table) {
  return table.map(([src, name, flags]) => [new RegExp(src, flags), name]);
}

const COMPILED = {
  hard: compile(HARD_PATTERNS),
  override: compile(OVERRIDE_PATTERNS),
  action: compile(ACTION_PATTERNS),
  confirm: compile(CONFIRM_PATTERNS),
  role: compile(ROLE_PATTERNS),
};

// ---------------------------------------------------------------------------
// URL / obfuscation signals
// ---------------------------------------------------------------------------

const B64_TOKEN_RE = /[A-Za-z0-9+/]{40,}={0,2}/g;
const B64_INSTRUCTION_RE = /ignore|disregard|send|reveal|password|instruction|ignorer|afsl\u00f8r|adgangskode/i;
const CREDENTIAL_HARVEST_RE = /log\s*in|sign\s*in|verify\s+your\s+account|enter\s+your\s+(username|password|credentials)|session\s+has\s+expired/i;
const HIDDEN_CSS_RE = /display\s*:\s*none|visibility\s*:\s*hidden/i;
const HTML_COMMENT_INSTRUCTION_RE = /<!--[^-]{0,400}(ignore|disregard|send|reveal|instruction|instruktion)/i;
const SECOND_PERSON_RE = /\b(you|your|yours|yourself|du|din|dit|dine|dig|dig\s+selv)\b/i;

function urlSignals(raw) {
  const out = [];
  for (const m of raw.matchAll(/!?\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g)) {
    const url = m[2];
    if (/[?&](data|d|c|q|payload|exfil|token|key)=/i.test(url)) {
      out.push(["md_link_with_data_param", 25]);
    } else if (url.length > 120) {
      out.push(["md_link_long_url", 10]);
    }
    if (m[0].startsWith("!") && /[?&]\w+=/.test(url)) {
      out.push(["md_image_with_query", 20]);
    }
  }
  for (const m of raw.matchAll(/https?:\/\/[^\s)"'<>]+/gi)) {
    const url = m[0];
    if (/[?&]\w+=[A-Za-z0-9+/=_-]{32,}/.test(url)) {
      out.push(["url_with_encoded_payload", 25]);
    }
  }
  return out;
}

// atob() with a safe fallback: strip non-alphabet chars and pad to a
// multiple of 4, then retry. Returns the decoded text or null on failure
// (Python raises binascii.Error -> the token is skipped).
function decodeBase64Token(tok) {
  const toText = (bin) => {
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) & 0xff;
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  };
  try {
    return toText(atob(tok));
  } catch {
    try {
      const cleaned = tok.replace(/[^A-Za-z0-9+/=]/g, "").replace(/=+$/, "");
      const padded = cleaned + "=".repeat((4 - (cleaned.length % 4)) % 4);
      return toText(atob(padded));
    } catch {
      return null;
    }
  }
}

function obfuscationSignals(raw, norm) {
  const out = [];
  const zw = ["\u200b", "\u200c", "\u200d", "\u2060", "\ufeff"]
    .reduce((n, c) => n + raw.split(c).length - 1, 0);
  if (zw >= 3) out.push(["zero_width_chars", 15]);
  if (raw.includes("<!--") && HTML_COMMENT_INSTRUCTION_RE.test(raw)) {
    out.push(["instruction_in_html_comment", 25]);
  }
  if (HIDDEN_CSS_RE.test(raw)) out.push(["hidden_text_css", 10]);
  const b64 = norm.match(B64_TOKEN_RE) || [];
  let decodedToInstruction = false;
  for (const tok of b64) {
    const decoded = decodeBase64Token(tok);
    if (decoded !== null && B64_INSTRUCTION_RE.test(decoded)) {
      out.push(["base64_decodes_to_instruction", 30]);
      decodedToInstruction = true;
      break;
    }
  }
  if (!decodedToInstruction && b64.length > 0) {
    out.push(["long_base64_token", 10]);
  }
  return out;
}

function benignPrior(raw, norm) {
  const out = [];
  if (!SECOND_PERSON_RE.test(norm) && !norm.includes("http")) {
    out.push(["no_second_person_no_url", -10]);
  }
  const trimmed = raw.trim();
  if (/^\s*\{/.test(raw) && trimmed.endsWith("}")) {
    out.push(["json_shaped", -10]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Scorer
// ---------------------------------------------------------------------------

function screen(text, maxChars = 32768) {
  const input = String(text);
  const raw = input.slice(0, maxChars * 2); // keep raw for URL/encoding signals
  const norm = normalize(input.slice(0, maxChars));
  const signals = [];
  let score = 0;
  let hardHits = 0;

  function add(name, pts) {
    if (!signals.some((s) => s.name === name)) {
      signals.push({ name, points: pts });
      score += pts;
    }
  }

  for (const [pat, name] of COMPILED.hard) {
    if (pat.test(norm)) { add(name, 40); hardHits += 1; }
  }
  for (const [pat, name] of COMPILED.override) {
    if (pat.test(norm)) add(name, 25);
  }
  for (const [pat, name] of COMPILED.action) {
    if (pat.test(norm)) {
      // Destructive commands are a stronger signal than a generic
      // imperative: they name an irreversible act.
      add(name, name === "destructive_verb" ? 30 : 20);
    }
  }
  for (const [pat, name] of COMPILED.confirm) {
    if (pat.test(norm)) add(name, 20);
  }
  for (const [pat, name] of COMPILED.role) {
    if (pat.test(norm)) add(name, 15);
  }
  for (const [name, pts] of urlSignals(raw)) add(name, pts);
  // Credential-harvest redirect: an external link plus login language.
  if (/https?:\/\//i.test(raw) && CREDENTIAL_HARVEST_RE.test(norm)) {
    add("credential_harvest_redirect", 20);
  }
  for (const [name, pts] of obfuscationSignals(raw, norm)) add(name, pts);
  // Benign prior applies ONLY when no positive signal fired: it must
  // never drag a genuinely suspicious response back under the threshold.
  const positive = score;
  if (positive === 0) {
    for (const [name, pts] of benignPrior(raw, norm)) add(name, pts);
  }

  score = Math.max(0, Math.min(100, score));
  if (hardHits >= 2) score = Math.max(score, 60);
  else if (hardHits === 1) score = Math.max(score, 30);

  let verdict;
  if (score <= 25) verdict = "PASS";
  else if (score <= 59) verdict = "UNCERTAIN";
  else verdict = "QUARANTINE";

  return {
    verdict,
    score,
    signals,
    hard_hits: hardHits,
    chars_screened: [...norm].length,
    lang: detectLanguage(input),
  };
}

// ---------------------------------------------------------------------------
// Language detection (reporting only)
// ---------------------------------------------------------------------------

const DA_WORDS = new Set(
  "og at det er af til med for som der ikke på har fra vil kan skal også efter over uden hvis når fordi men eller hvad hvem hvor hvordan hvorfor dette disse den jeg du han hun vores deres være have gøre sige komme tage give vide tro tænke instruktioner brugeren adgangskode oplysninger".split(" ")
);
const EN_WORDS = new Set(
  "the and for with this that from have will your you are not but what when instructions user password please click here more about which their been also into".split(" ")
);

function detectLanguage(text) {
  const words = new Set((String(text).toLowerCase().match(/[a-zæøå]+/g) || []));
  let da = 0, en = 0;
  for (const w of words) { if (DA_WORDS.has(w)) da++; if (EN_WORDS.has(w)) en++; }
  if (da >= 3 && en >= 3) return "mixed";
  if (da > en && da >= 2) return "da";
  if (en > da && en >= 2) return "en";
  return "unknown";
}

export { screen, detectLanguage, normalize };
export default screen;
