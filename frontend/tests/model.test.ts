import { describe, expect, it } from "vitest";
import { CURRENT_USER, counterpart, formatDate, person, rememberDisplayNames, type Agreement } from "@/app/components/workspace/model";

const agreement = (creator: string, participant: string): Agreement => ({
  id: "a1", creator_id: creator, participant_id: participant, title: "T", description: "", status: "open", accepted_at: null, date: "2026-11-01T00:00:00Z",
});

describe("person", () => {
  it("falls back to a short user ID when no display name is known", () => {
    const p = person("0f8fad5b-d9cb-469f-a165-70867728950e");
    expect(p.name).toBe("User 0f8fad5b");
    expect(p.initials).toBe("U0");
  });

  it("uses remembered display names and derives two-letter initials", () => {
    rememberDisplayNames({ "id-alice": "Alice Marie Rivera" });
    expect(person("id-alice")).toMatchObject({ name: "Alice Marie Rivera", initials: "AM" });
  });
});

describe("counterpart", () => {
  it("returns the participant when the current user created the agreement", () => {
    rememberDisplayNames({ "id-bob": "Bob Chen" });
    expect(counterpart(agreement(CURRENT_USER, "id-bob")).name).toBe("Bob Chen");
  });

  it("returns the creator when the current user is the participant", () => {
    rememberDisplayNames({ "id-bob": "Bob Chen" });
    expect(counterpart(agreement("id-bob", CURRENT_USER)).name).toBe("Bob Chen");
  });
});

describe("formatDate", () => {
  it("formats in UTC so dates do not shift by time zone", () => {
    expect(formatDate("2026-11-01T00:30:00Z")).toBe("Nov 1, 2026");
  });
});
