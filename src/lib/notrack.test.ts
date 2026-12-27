/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import html from "../../index.html?raw";

const HOST = "www.schedula.xyz";
const FLAG = "ga-disable-G-Z7WBMVTNYJ";

// The inline GA script exactly as it ships in index.html.
const gaScript =
  [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1])
    .find((code) => code.includes("gtag('config'")) ?? "";

interface Visit {
  search?: string;
  webdriver?: boolean;
  storage?: Map<string, string> | "blocked";
}

interface Call {
  command: unknown;
  disabled: boolean;
}

function visit({ search = "", webdriver = false, storage = new Map() }: Visit): {
  disabled: boolean;
  calls: Call[];
} {
  const calls: Call[] = [];
  const win: Record<string, unknown> = {};
  const dataLayer = {
    push: (args: ArrayLike<unknown>): number =>
      calls.push({ command: args[0], disabled: win[FLAG] === true }),
  };
  win.dataLayer = dataLayer;
  const blocked = (): never => {
    throw new Error("storage blocked");
  };
  const localStorage =
    storage === "blocked"
      ? { getItem: blocked, setItem: blocked, removeItem: blocked }
      : {
          getItem: (key: string): string | null => storage.get(key) ?? null,
          setItem: (key: string, value: string): void => void storage.set(key, value),
          removeItem: (key: string): void => void storage.delete(key),
        };
  const document = { createElement: () => ({}), head: { appendChild: () => undefined } };

  new Function("window", "dataLayer", "location", "localStorage", "navigator", "document", gaScript)(
    win,
    dataLayer,
    { hostname: HOST, search },
    localStorage,
    { webdriver },
    document,
  );

  return { disabled: win[FLAG] === true, calls };
}

describe("analytics opt-out (?notrack)", () => {
  it("leaves a normal visit tracked", () => {
    const { disabled, calls } = visit({});
    expect(disabled).toBe(false);
    expect(calls.map((call) => call.command)).toEqual(["js", "config"]);
  });

  it("stores ?notrack=1 and disables GA before config, on later visits too", () => {
    const storage = new Map<string, string>();
    const first = visit({ search: "?notrack=1", storage });
    expect(storage.get("notrack")).toBe("1");
    expect(first.calls.every((call) => call.disabled)).toBe(true);
    expect(visit({ storage }).disabled).toBe(true);
  });

  it("clears the opt-out with ?notrack=0", () => {
    const storage = new Map([["notrack", "1"]]);
    expect(visit({ search: "?notrack=0", storage }).disabled).toBe(false);
    expect(storage.has("notrack")).toBe(false);
  });

  it("disables GA for automated browsers without storing anything", () => {
    const storage = new Map<string, string>();
    expect(visit({ webdriver: true, storage }).disabled).toBe(true);
    expect(storage.size).toBe(0);
  });

  it("survives blocked storage", () => {
    const normal = visit({ search: "?notrack=1", storage: "blocked" });
    expect(normal.disabled).toBe(false);
    expect(normal.calls).toHaveLength(2);
    expect(visit({ webdriver: true, storage: "blocked" }).disabled).toBe(true);
  });
});
