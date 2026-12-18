export interface TmiCommandOption {
    value: string;
    labelKey: string;
    needsPrefab?: boolean;
    prefabKind?: 'season' | 'event';
    needsNum?: boolean;
    needsMessage?: boolean;
    needsCommand?: boolean;
    defaultNum?: number;
}

export const TMI_CONSOLE_OPERATIONS: TmiCommandOption[] = [
    {value: 'generate', labelKey: 'tmi.cmd.generate', needsPrefab: true, needsNum: true, defaultNum: 1},
    {value: 'teleport', labelKey: 'tmi.cmd.teleport', needsPrefab: true},
    {value: 'deleteItem', labelKey: 'tmi.cmd.deleteItem', needsPrefab: true, needsNum: true, defaultNum: 3},
];

export const TMI_QUICK_COMMANDS: { cmdType: string; labelKey: string; num?: number; needsPlayer?: boolean }[] = [
    {cmdType: 'health', labelKey: 'tmi.quick.fullHealth', num: 100, needsPlayer: true},
    {cmdType: 'hunger', labelKey: 'tmi.quick.fullHunger', num: 100, needsPlayer: true},
    {cmdType: 'sanity', labelKey: 'tmi.quick.fullSanity', num: 100, needsPlayer: true},
    {cmdType: 'resurrect', labelKey: 'tmi.quick.resurrect', needsPlayer: true},
    {cmdType: 'godMode', labelKey: 'tmi.quick.godMode', needsPlayer: true},
    {cmdType: 'creativeMode', labelKey: 'tmi.quick.creativeMode', needsPlayer: true},
    {cmdType: 'invisible', labelKey: 'tmi.quick.invisible', needsPlayer: true},
    {cmdType: 'clearInventory', labelKey: 'tmi.quick.clearInventory', needsPlayer: true},
    {cmdType: 'save', labelKey: 'tmi.quick.save'},
];

export const TMI_AUTOMATION_COMMANDS: TmiCommandOption[] = [
    ...TMI_CONSOLE_OPERATIONS,
    {value: 'announce', labelKey: 'tmi.cmd.announce', needsMessage: true},
    {value: 'season', labelKey: 'tmi.cmd.season', needsPrefab: true, prefabKind: 'season'},
    {value: 'skipDays', labelKey: 'tmi.cmd.skipDays', needsNum: true, defaultNum: 1},
    {value: 'nextPhase', labelKey: 'tmi.cmd.nextPhase'},
    {value: 'rainOn', labelKey: 'tmi.cmd.rainOn'},
    {value: 'rainOff', labelKey: 'tmi.cmd.rainOff'},
    {value: 'moonstormOn', labelKey: 'tmi.cmd.moonstormOn'},
    {value: 'moonstormOff', labelKey: 'tmi.cmd.moonstormOff'},
    {value: 'health', labelKey: 'tmi.quick.fullHealth', needsNum: true, defaultNum: 100},
    {value: 'hunger', labelKey: 'tmi.quick.fullHunger', needsNum: true, defaultNum: 100},
    {value: 'sanity', labelKey: 'tmi.quick.fullSanity', needsNum: true, defaultNum: 100},
    {value: 'resurrect', labelKey: 'tmi.quick.resurrect'},
    {value: 'godMode', labelKey: 'tmi.quick.godMode'},
    {value: 'creativeMode', labelKey: 'tmi.quick.creativeMode'},
    {value: 'invisible', labelKey: 'tmi.quick.invisible'},
    {value: 'clearInventory', labelKey: 'tmi.quick.clearInventory'},
    {value: 'save', labelKey: 'tmi.quick.save'},
    {value: 'revealMap', labelKey: 'tmi.cmd.revealMap'},
    {value: 'clearMap', labelKey: 'tmi.cmd.clearMap'},
    {value: 'raw', labelKey: 'tmi.cmd.raw', needsCommand: true},
];

export const SEASON_OPTIONS = [
    {value: 'spring', labelKey: 'tmi.season.spring'},
    {value: 'summer', labelKey: 'tmi.season.summer'},
    {value: 'autumn', labelKey: 'tmi.season.autumn'},
    {value: 'winter', labelKey: 'tmi.season.winter'},
];

export function commandOption(cmdType: string): TmiCommandOption {
    return TMI_AUTOMATION_COMMANDS.find((c) => c.value === cmdType) || {value: cmdType, labelKey: cmdType};
}
