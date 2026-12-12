export type Setting = {
  name: string;
  acknowledgeable: boolean;
} & (
  | { type: "boolean"; value: boolean }
  | { type: "select"; options: { id: string; name: string }[]; value: string }
);
// Workaround for TypeScript getting too specific with its types for `value`.
const _setting = (s: Setting) => s;
const settings = {
  "cotsu-tools-katakana-mode": _setting({
    name: "Katakana statt Hiragana bei Übungen nutzen",
    acknowledgeable: false,
    type: "boolean",
    value: false,
  }),
  "cotsu-tools-shuffle-summary": _setting({
    name: "Am Ende einer Übung die Vokabelübersicht mischen",
    acknowledgeable: false,
    type: "boolean",
    value: false,
  }),
  "cotsu-tools-hide-question-maturity": _setting({
    name: "Fortschritt einer Vokabel während Übungen verstecken",
    acknowledgeable: false,
    type: "boolean",
    value: false,
  }),
  "cotsu-tools-font": _setting({
    name: "Japanische Schriftart",
    acknowledgeable: true,
    type: "select",
    options: [
      { id: "default", name: "Klee One (Standart)" },
      { id: "yuji-syuku", name: "Yuji Syuku" },
      { id: "lubrifont", name: "WDXL Lubrifont JP N" },
      { id: "851tegakizatsu", name: "851 Tegaki Zatsu" },
    ],
    value: "default",
  }),
} satisfies Record<string, Setting>;
export type SettingID = keyof typeof settings;
export type SettingValue<ID extends SettingID> = (typeof settings)[ID]["value"];
export const SETTING_IDS = Object.keys(settings) as SettingID[];

const STORAGE_KEY = "cotsu-tools";
const ACKNOWLEDGED_STORAGE_KEY = "cotsu-tools-acknowledged";

const loadedSettingsString = localStorage.getItem(STORAGE_KEY);
if (loadedSettingsString) {
  let parsedLoadedSettingsString: unknown = JSON.parse(loadedSettingsString);
  if (
    parsedLoadedSettingsString &&
    typeof parsedLoadedSettingsString === "object" &&
    !Array.isArray(parsedLoadedSettingsString)
  ) {
    // For compatibility; settings used to be stored as an object.
    parsedLoadedSettingsString = Object.entries(parsedLoadedSettingsString);
  }
  if (Array.isArray(parsedLoadedSettingsString)) {
    parsedLoadedSettingsString.forEach((arr: unknown) => {
      if (!Array.isArray(arr)) return;
      const name: unknown = arr[0];
      const value: unknown = arr[1];
      if (typeof name !== "string" || !(name in settings)) return;
      const setting = settings[name as SettingID];
      if (
        (setting.type === "boolean" && typeof value === "boolean") ||
        (setting.type === "select" && typeof value === "string")
      ) {
        setting.value = value;
      }
    });
  }
}

const loadedAcknowledgedString = localStorage.getItem(ACKNOWLEDGED_STORAGE_KEY);
let acknowledged: SettingID[];
if (loadedAcknowledgedString) {
  acknowledged = JSON.parse(loadedAcknowledgedString);
} else {
  if (loadedSettingsString) {
    // Not installed for the first time.
    acknowledged = SETTING_IDS.filter((id) => !settings[id].acknowledgeable);
  } else {
    // Installed for the first time.
    acknowledged = SETTING_IDS;
  }
  localStorage.setItem(ACKNOWLEDGED_STORAGE_KEY, JSON.stringify(acknowledged));
}

export const getSetting = <ID extends SettingID>(
  id: ID,
): Readonly<(typeof settings)[ID]> => settings[id];

export const setSetting = <ID extends SettingID>(
  id: ID,
  value: SettingValue<ID>,
) => {
  settings[id].value = value;
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(
      (Object.keys(settings) as SettingID[]).map((id) => [
        id,
        settings[id].value,
      ]),
    ),
  );
  addSettingsToDOM();
};

export const doAcknowledgeableSettingsExist = () =>
  SETTING_IDS.some(
    (id) => settings[id].acknowledgeable && !acknowledged.includes(id),
  );
export const isAcknowledged = (id: SettingID) => acknowledged.includes(id);
export const acknowledgeSettings = () => {
  acknowledged = SETTING_IDS;
  localStorage.setItem(ACKNOWLEDGED_STORAGE_KEY, JSON.stringify(acknowledged));
};

export const addSettingsToDOM = () => {
  (Object.keys(settings) as SettingID[]).forEach((name) => {
    if (settings[name].type === "boolean") {
      document.body.classList.toggle(name, settings[name].value);
    } else if (settings[name].type === "select") {
      document.body.setAttribute(`data-${name}`, settings[name].value);
    }
  });
};
