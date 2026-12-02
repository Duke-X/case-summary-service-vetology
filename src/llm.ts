export type Prompt = { system: string; data: string };

export type ModelReply = {
  text: string;
  promptTokens: number;
  completionTokens: number;
};

// Any model, real or fake, must look like this
export type Llm = {
  model: string;
  generate(prompt: Prompt): Promise<ModelReply>;
};

const PLAIN_WORDS: [RegExp, string][] = [
  [/cardiomegaly/i, "the heart looks larger than normal"],
  [/constipation/i, "there are signs of constipation"],
  [/fracture/i, "there is a broken bone"],
  [/effusion/i, "there is extra fluid in a joint"],
  [/asthma/i, "the lungs show changes seen with asthma"],
  [/dysplasia/i, "the hip joints have not formed perfectly"],
  [/stones/i, "there are small stones in the bladder"],
  [/disc space/i, "there is a narrowed space in the spine"],
  [/kidneys/i, "the kidneys look different from normal"],
  [/torsion/i, "the stomach is swollen and twisted, which is an emergency"],
  [/stasis/i, "the gut has slowed down"],
  [/arthritis/i, "there is mild joint wear (arthritis)"],
  [/swelling/i, "there is some swelling"],
  [/nodule/i, "there is a small spot in a lung"],
];

const NOTHING_WRONG = /\b(no|normal|clear|healthy|healed)\b/i;
const FOLLOW_UP = /recommend|advised|required|recheck|repeat/i;
const NEGATED = /\b(no|not|without|none)\b/i;

// true if any part of the findings asks for follow-up and is not negated.
// Parts are split at . ; and , so "No recheck required" does not cancel "Recommend echo".
function needsFollowUp(findings: string) {
  return findings.split(/[.;,]/).some((part) => FOLLOW_UP.test(part) && !NEGATED.test(part));
}

// A fake model: no key, no internet, same answer every time
export const stubLlm: Llm = {
  model: "stub",
  async generate({ system, data }) {
    const { species, findings } = JSON.parse(data) as { species: string; findings: string };

    const problems = findings
      .split(".")
      .filter((sentence) => !NOTHING_WRONG.test(sentence))
      .flatMap((sentence) => PLAIN_WORDS.filter(([term]) => term.test(sentence)).map(([, words]) => words));

    const followUpRecommended = needsFollowUp(findings);

    const summary = [
      `We have looked at the images of your ${species.toLowerCase()}.`,
      problems.length ? `In simple words, ${problems.join(" and ")}.` : "Your vet can explain the full results.",
      followUpRecommended ? "A follow-up is recommended." : "",
    ]
      .filter(Boolean)
      .join(" ");

    const text = JSON.stringify({ summary, followUpRecommended });

    // rough estimate: about 4 characters per token
    const tokens = (value: string) => Math.ceil(value.length / 4);
    return { text, promptTokens: tokens(system + data), completionTokens: tokens(text) };
  },
};
