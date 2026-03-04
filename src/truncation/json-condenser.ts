const LARGE_TEXT_FIELDS = new Set(["body", "diff", "patch", "content", "description"]);
const FIELD_TRIM_LENGTH = 200;

type JsonValue = string | number | boolean | null | JsonObject | JsonArray;
type JsonObject = { [key: string]: JsonValue };
type JsonArray = JsonValue[];

function trimFields(value: JsonValue): JsonValue {
  if (Array.isArray(value)) {
    return value.map(trimFields);
  }
  if (value !== null && typeof value === "object") {
    const result: JsonObject = {};
    for (const [k, v] of Object.entries(value)) {
      if (LARGE_TEXT_FIELDS.has(k) && typeof v === "string" && v.length > FIELD_TRIM_LENGTH) {
        result[k] = `${v.slice(0, FIELD_TRIM_LENGTH)}...[truncated]`;
      } else {
        result[k] = trimFields(v);
      }
    }
    return result;
  }
  return value;
}

function trimArrayTail(value: JsonValue, budget: number): JsonValue {
  if (!Array.isArray(value)) return value;

  let serialized = JSON.stringify(value);
  if (serialized.length <= budget) return value;

  // Drop items from end until within budget
  let arr = [...value];
  const originalLen = arr.length;
  while (arr.length > 0 && serialized.length > budget) {
    arr = arr.slice(0, arr.length - 1);
    serialized = JSON.stringify(arr);
  }

  const dropped = originalLen - arr.length;
  if (dropped > 0) {
    (arr as (JsonValue | { _note: string })[]).push({
      _note: `[${dropped} more items omitted — use cli_read_more to paginate]`,
    });
  }
  return arr;
}

/**
 * Attempt to condense JSON output before hard truncation.
 * Returns the (possibly condensed) string, or the original if not valid JSON.
 */
export function condense(output: string, pageBudget: number): string {
  let parsed: JsonValue;
  try {
    parsed = JSON.parse(output);
  } catch {
    return output; // Not JSON — let truncator handle it
  }

  // 1. Trim large text fields
  const trimmed = trimFields(parsed);

  // 2. If still oversized, drop array tail
  const highWater = Math.floor(pageBudget * 1.5);
  const condensed = trimArrayTail(trimmed, highWater);

  return JSON.stringify(condensed, null, 2);
}
