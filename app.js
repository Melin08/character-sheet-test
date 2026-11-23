"use strict";

const firebaseConfig = {
  apiKey: "AIzaSyAIKe_hrxyQvn4uebwU5OZrP2qf-FwK0Rg",
  authDomain: "character-sheet-bd250.firebaseapp.com",
  projectId: "character-sheet-bd250",
  storageBucket: "character-sheet-bd250.firebasestorage.app",
  messagingSenderId: "881155587941",
  appId: "1:881155587941:web:45087fba9dc7154fddeb8c",
  measurementId: "G-E0LD6CXQ2W"
};

let auth = null;
let db = null;
let analytics = null;
let currentUser = null;

try {
  if (typeof firebase !== "undefined") {
    firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
    if (firebase.analytics) analytics = firebase.analytics();
  }
} catch (err) {
  console.warn("Firebase initialization skipped or failed:", err);
}

const ROSTER_STORAGE_KEY = "badman_char_roster_v1";
const ACTIVE_CHAR_ID_KEY = "badman_active_char_id";
const THEME_STORAGE_KEY = "badman_active_theme_v2";
const CAMPAIGN_ROOM_KEY = "badman_active_campaign_room";
const RECENT_ROOMS_KEY = "badman_recent_rooms_v1";
const CREATED_ROOMS_KEY = "badman_created_dm_rooms_v1";
const DM_ROOM_KEY = "badman_active_dm_room";
const SOUND_MUTED_KEY = "codex_sound_muted_v1";
const AUTO_SHARE_ROLLS_KEY = "codex_auto_share_rolls_v1";
const DICE_HIST_KEY_PREFIX = "codex_dice_hist_v1_";
const OFFLINE_SYNC_QUEUE_KEY = "codex_offline_sync_queue_v1";
const HANDOUTS_SEEN_KEY = "codex_handouts_seen_at_v1";

let linkedPartyMapRoomId = "";
let linkedPartyMapName = "";
let activeDmRollRequest = null;

let activeCharId = localStorage.getItem(ACTIVE_CHAR_ID_KEY) || "default";
let connectedCampaignRoom = localStorage.getItem(CAMPAIGN_ROOM_KEY) || "";
let activeDMRoomCode = localStorage.getItem(DM_ROOM_KEY) || "";

let myCharacterAvatar = "";
let myCharacterSpells = [];
let myCharacterTraits = [];
let myCharacterWeapons = [
  { name: "", dmg: "", type: "", notes: "" },
  { name: "", dmg: "", type: "", notes: "" }
];
let myCustomResources = [];
let myStructuredInventory = [];
let myCompanions = [];
let myActiveConditions = [];
let myBlurredPills = [];
let myHandouts = [];
let myClaimedHandoutIds = [];
let myClassLevels = [];
let partyRoomHandouts = [];
let activeHandoutFilter = "all";
let currentExplainingCondition = null;
let activeDiscordFormat = "markdown";
let diceRollHistory = [];
let lastBroadcastRoll = null;
let lastWeaponCritIndex = null;
let isCharacterOverencumbered = false;
let castPopoverState = null;

// UI Filter & Dice States
let currentDiceMode = "norm"; // "norm" | "adv" | "dis"
let manualDiceMode = "norm"; // Player-selected mode before condition defaults
let conditionImposedDiceMode = null; // "adv" | "dis" while a condition default is active
let lastRollCategory = null; // "check" | "save" | "attack"
let lastRollAttr = null;
let isDiceRollerOpen = false;
let activeTraitCategoryFilter = "all";
let activeSpellLevelFilter = "all";
let isPartyDockCollapsed = false;
let filterProficientSkillsOnly = false;

// Party Chat State
let partyChatUnsubscribe = null;
let partyHandoutsUnsubscribe = null;
let cachedChatMessages = [];
let isFloatingChatOpen = false;
let unreadChatCount = 0;
let activeChatRoomOverride = null;
let isJoinedViaAdminPanel = false;

function getActiveChatRoomCode() {
  return activeChatRoomOverride || connectedCampaignRoom || activeDMRoomCode || "";
}
let partyChannels = [
  { id: "general", name: "general", isDefault: true, allowedMembers: [] }
];
let activePartyChannelId = "general";
let unreadPerChannel = {};

const apiCache = {};

let allSpellsCache = [];
let allTraitsCache = [];

// DM & Player Real-Time Listener State
let dmListenerUnsubscribe = null;
let playerPartyListUnsubscribe = null;
let playerRoomDocUnsubscribe = null;
let currentInspectedMemberId = null;
let cachedRoomMembers = [];

const DND_CLASSES = [
  "Barbarian", "Bard", "Cleric", "Druid", "Fighter",
  "Monk", "Paladin", "Ranger", "Rogue", "Sorcerer",
  "Warlock", "Wizard", "Artificer", "Blood Hunter"
];

const DND_CLASS_DEFAULTS = {
  Barbarian: { hitDie: "12", saves: ["str", "con"], spellAbility: "", resourceName: "Rages" },
  Bard: { hitDie: "8", saves: ["dex", "cha"], spellAbility: "CHA", resourceName: "Bardic Inspiration" },
  Cleric: { hitDie: "8", saves: ["wis", "cha"], spellAbility: "WIS", resourceName: "Channel Divinity" },
  Druid: { hitDie: "8", saves: ["int", "wis"], spellAbility: "WIS", resourceName: "Wild Shape" },
  Fighter: { hitDie: "10", saves: ["str", "con"], spellAbility: "", resourceName: "Action Surge" },
  Monk: { hitDie: "8", saves: ["str", "dex"], spellAbility: "", resourceName: "Ki Points" },
  Paladin: { hitDie: "10", saves: ["wis", "cha"], spellAbility: "CHA", resourceName: "Lay on Hands" },
  Ranger: { hitDie: "10", saves: ["str", "dex"], spellAbility: "WIS", resourceName: "" },
  Rogue: { hitDie: "8", saves: ["dex", "int"], spellAbility: "", resourceName: "" },
  Sorcerer: { hitDie: "6", saves: ["con", "cha"], spellAbility: "CHA", resourceName: "Sorcery Points" },
  Warlock: { hitDie: "8", saves: ["wis", "cha"], spellAbility: "CHA", resourceName: "Eldritch Invocations" },
  Wizard: { hitDie: "6", saves: ["int", "wis"], spellAbility: "INT", resourceName: "Arcane Recovery" },
  Artificer: { hitDie: "8", saves: ["con", "int"], spellAbility: "INT", resourceName: "Infusions" },
  "Blood Hunter": { hitDie: "10", saves: ["dex", "int"], spellAbility: "INT", resourceName: "Blood Maledict" }
};

const DND_RACE_SPEEDS = {
  Dwarf: 25, "Hill Dwarf": 25, "Mountain Dwarf": 25, Duergar: 25,
  Halfling: 25, "Lightfoot Halfling": 25, "Stout Halfling": 25, "Ghostwise Halfling": 25,
  Gnome: 25, "Forest Gnome": 25, "Rock Gnome": 25, "Deep Gnome (Svirfneblin)": 25,
  "Wood Elf": 35, "Half-Elf (Wood Elf)": 35
};

const INCAPACITATING_CONDITIONS = new Set(["incapacitated", "paralyzed", "petrified", "stunned", "unconscious"]);
let lastSyncedHitDiceLevel = 1;
let isApplyingLoadedCharacter = false;

const DND_RACES_CATALOG = [
  { race: "Dragonborn", subraces: ["Black Dragonborn", "Blue Dragonborn", "Brass Dragonborn", "Bronze Dragonborn", "Copper Dragonborn", "Gold Dragonborn", "Green Dragonborn", "Red Dragonborn", "Silver Dragonborn", "White Dragonborn"] },
  { race: "Dwarf", subraces: ["Hill Dwarf", "Mountain Dwarf", "Duergar"] },
  { race: "Elf", subraces: ["High Elf", "Wood Elf", "Dark Elf (Drow)", "Eladrin", "Sea Elf", "Shadar-kai"] },
  { race: "Gnome", subraces: ["Forest Gnome", "Rock Gnome", "Deep Gnome (Svirfneblin)"] },
  { race: "Half-Elf", subraces: ["Half-Elf (Standard)", "Half-Elf (Aquatic)", "Half-Elf (Drow)", "Half-Elf (Wood Elf)"] },
  { race: "Half-Orc", subraces: ["Half-Orc"] },
  { race: "Halfling", subraces: ["Lightfoot Halfling", "Stout Halfling", "Ghostwise Halfling"] },
  { race: "Human", subraces: ["Standard Human", "Variant Human"] },
  { race: "Tiefling", subraces: ["Tiefling (Bloodline of Asmodeus)", "Tiefling (Bloodline of Baalzebul)", "Tiefling (Bloodline of Dispater)", "Tiefling (Bloodline of Fierna)", "Tiefling (Bloodline of Glasya)", "Tiefling (Bloodline of Levistus)", "Tiefling (Bloodline of Mammon)", "Tiefling (Bloodline of Mephistopheles)", "Tiefling (Bloodline of Zariel)", "Feral Tiefling"] },
  { race: "Aasimar", subraces: ["Protector Aasimar", "Scourge Aasimar", "Fallen Aasimar"] },
  { race: "Genasi", subraces: ["Air Genasi", "Earth Genasi", "Fire Genasi", "Water Genasi"] },
  { race: "Goliath", subraces: ["Goliath"] },
  { race: "Tabaxi", subraces: ["Tabaxi"] },
  { race: "Tortle", subraces: ["Tortle"] },
  { race: "Kenku", subraces: ["Kenku"] },
  { race: "Firbolg", subraces: ["Firbolg"] },
  { race: "Changeling", subraces: ["Changeling"] },
  { race: "Warforged", subraces: ["Warforged"] }
];

const SRD_SPELL_LEVELS = {
  "acid-arrow": 2, "acid-splash": 0, "aid": 2, "alarm": 1, "alter-self": 2, "animal-friendship": 1,
  "animal-messenger": 2, "animal-shapes": 8, "animate-dead": 3, "animate-objects": 5, "antimagic-field": 8,
  "antipathy-sympathy": 8, "arcane-eye": 4, "arcane-hand": 5, "arcane-lock": 2, "arcane-sword": 7,
  "arcanists-magic-aura": 2, "astral-projection": 9, "augury": 2, "awaken": 5, "bane": 1, "banishment": 4,
  "barkskin": 2, "beacon-of-hope": 3, "bestow-curse": 3, "black-tentacles": 4, "blade-barrier": 6,
  "bless": 1, "blight": 4, "blindness-deafness": 2, "blink": 3, "blur": 2, "branding-smite": 2,
  "burning-hands": 1, "call-lightning": 3, "calm-emotions": 2, "chain-lightning": 6, "charm-person": 1,
  "chill-touch": 0, "circle-of-death": 6, "clairvoyance": 3, "clone": 8, "cloudkill": 5, "color-spray": 1,
  "command": 1, "commune": 5, "commune-with-nature": 5, "comprehend-languages": 1, "cone-of-cold": 5,
  "confusion": 4, "conjure-animals": 3, "conjure-celestial": 7, "conjure-elemental": 5, "conjure-fey": 6,
  "conjure-minor-elementals": 4, "conjure-woodland-beings": 4, "contact-other-plane": 5, "contagion": 5,
  "contingency": 6, "continual-flame": 2, "control-water": 4, "control-weather": 8, "counterspell": 3,
  "create-food-and-water": 3, "create-or-destroy-water": 1, "create-undead": 6, "creation": 5,
  "cure-wounds": 1, "darkness": 2, "darkvision": 2, "daylight": 3, "death-ward": 4, "delayed-blast-fireball": 7,
  "demiplane": 8, "detect-evil-and-good": 1, "detect-magic": 1, "detect-poison-and-disease": 1,
  "detect-thoughts": 2, "dimension-door": 4, "disguise-self": 1, "disintegrate": 6, "dispel-evil-and-good": 5,
  "dispel-magic": 3, "divination": 4, "divine-favor": 1, "divine-word": 7, "dominate-beast": 4,
  "dominate-monster": 8, "dominate-person": 5, "dream": 5, "earthquake": 8, "eldritch-blast": 0,
  "enhance-ability": 2, "enlarge-reduce": 2, "entangle": 1, "enthrall": 2, "etherealness": 7,
  "expeditious-retreat": 1, "eyebite": 6, "fabricate": 4, "faerie-fire": 1, "faithful-hound": 4,
  "false-life": 1, "fear": 3, "feather-fall": 1, "feeblemind": 8, "find-familiar": 1, "find-steed": 2,
  "find-the-path": 6, "find-traps": 2, "finger-of-death": 7, "fire-shield": 4, "fire-storm": 7,
  "fireball": 3, "fire-bolt": 0, "flame-blade": 2, "flame-strike": 5, "flaming-sphere": 2, "flesh-to-stone": 6,
  "fly": 3, "fog-cloud": 1, "forbiddance": 6, "forcecage": 7, "foresight": 9, "freedom-of-movement": 4,
  "freezing-sphere": 6, "gaseous-form": 3, "gate": 9, "geas": 5, "gentle-repose": 2, "glibness": 8,
  "globe-of-invulnerability": 6, "glyph-of-warding": 3, "grease": 1, "greater-invisibility": 4,
  "greater-restoration": 5, "guardian-of-faith": 4, "guards-and-wards": 6, "guidance": 0, "guiding-bolt": 1,
  "gust-of-wind": 2, "hallow": 5, "hallucinatory-terrain": 4, "harm": 6, "haste": 3, "heal": 6,
  "healing-word": 1, "heat-metal": 2, "hellish-rebuke": 1, "heroes-feast": 6, "heroism": 1, "hideous-laughter": 1,
  "hold-monster": 5, "hold-person": 2, "holy-aura": 8, "hunters-mark": 1, "hypnotic-pattern": 3,
  "ice-storm": 4, "identify": 1, "illusory-script": 1, "imprisonment": 9, "incendiary-cloud": 8,
  "inflict-wounds": 1, "insect-plague": 5, "instant-summons": 6, "invisibility": 2, "jump": 1, "knock": 2,
  "legend-lore": 5, "lesser-restoration": 2, "levitate": 2, "light": 0, "lightning-bolt": 3,
  "locate-animals-or-plants": 2, "locate-creature": 4, "locate-object": 2, "longstrider": 1, "mage-armor": 1,
  "mage-hand": 0, "magic-circle": 3, "magic-jar": 6, "magic-missile": 1, "magic-mouth": 2, "magic-weapon": 2,
  "magnificent-mansion": 7, "major-image": 3, "mass-cure-wounds": 5, "mass-heal": 9, "mass-healing-word": 3,
  "mass-suggestion": 6, "maze": 8, "meld-into-stone": 3, "mending": 0, "message": 0, "meteor-swarm": 9,
  "mind-blank": 8, "minor-illusion": 0, "mirage-arcane": 7, "mirror-image": 2, "mislead": 5, "misty-step": 2,
  "modify-memory": 5, "moonbeam": 2, "move-earth": 6, "nondetection": 3, "pass-without-trace": 2,
  "passwall": 5, "phantasmal-killer": 4, "phantom-steed": 3, "planar-ally": 6, "planar-binding": 5,
  "plane-shift": 7, "plant-growth": 3, "poison-spray": 0, "polymorph": 4, "power-word-kill": 9,
  "power-word-stun": 8, "prayer-of-healing": 2, "prestidigitation": 0, "prismatic-spray": 7,
  "prismatic-wall": 9, "produce-flame": 0, "programmed-illusion": 6, "project-image": 7,
  "protection-from-energy": 3, "protection-from-evil-and-good": 1, "protection-from-poison": 2,
  "purify-food-and-drink": 1, "raise-dead": 5, "ray-of-enfeeblement": 2, "ray-of-frost": 0,
  "regenerate": 7, "reincarnate": 5, "remove-curse": 3, "resilient-sphere": 4, "resistance": 0,
  "resurrection": 7, "reverse-gravity": 7, "revivify": 3, "rope-trick": 2, "sacred-flame": 0,
  "sanctuary": 1, "scorching-ray": 2, "scrying": 5, "secret-chest": 4, "see-invisibility": 2, "seeming": 5,
  "sending": 3, "sequester": 7, "shapechange": 9, "shatter": 2, "shield": 1, "shield-of-faith": 1,
  "shillelagh": 0, "shocking-grasp": 0, "silence": 2, "silent-image": 1, "simulacrum": 7, "sleep": 1,
  "sleet-storm": 3, "slow": 3, "speak-with-animals": 1, "speak-with-dead": 3, "speak-with-plants": 3,
  "spider-climb": 2, "spike-growth": 2, "spirit-guardians": 3, "spiritual-weapon": 2, "stinking-cloud": 3,
  "stone-shape": 4, "stoneskin": 4, "storm-of-vengeance": 9, "suggestion": 2, "sunbeam": 6, "sunburst": 8,
  "symbol": 7, "telekinesis": 5, "telepathic-bond": 5, "teleport": 7, "teleportation-circle": 5,
  "thaumaturgy": 0, "thunderwave": 1, "time-stop": 9, "tiny-hut": 3, "tongues": 3, "transport-via-plants": 6,
  "tree-stride": 5, "true-polymorph": 9, "true-resurrection": 9, "true-seeing": 6, "true-strike": 0,
  "unseen-servant": 1, "vampiric-touch": 3, "vicious-mockery": 0, "wall-of-fire": 4, "wall-of-force": 5,
  "wall-of-ice": 6, "wall-of-stone": 5, "wall-of-thorns": 6, "warding-bond": 2, "water-breathing": 3,
  "water-walk": 3, "web": 2, "weird": 9, "wind-walk": 6, "wind-wall": 3, "wish": 9, "word-of-recall": 6,
  "zone-of-truth": 2, "hail-of-thorns": 1, "ensnaring-strike": 1, "zephyr-strike": 1, "cordon-of-arrows": 2,
  "healing-spirit": 2, "conjure-barrage": 3, "lightning-arrow": 3, "guardian-of-nature": 4, "conjure-volley": 5,
  "swift-quiver": 5, "compelled-duel": 1, "searing-smite": 1, "thunderous-smite": 1, "wrathful-smite": 1,
  "blinding-smite": 3, "crusaders-mantle": 3, "aura-of-vitality": 3, "staggering-smite": 4, "aura-of-life": 4,
  "aura-of-purity": 4, "banishing-smite": 5, "destructive-wave": 5, "circle-of-power": 5, "holy-weapon": 5,
  "find-greater-steed": 4, "armor-of-agathys": 1, "arms-of-hadar": 1, "hex": 1, "witch-bolt": 1,
  "crown-of-madness": 2, "shadow-blade": 2, "hunger-of-hadar": 3, "shadow-of-moil": 4, "sickening-radiance": 4,
  "synaptic-static": 5, "danse-macabre": 5, "negative-energy-flood": 5, "infernal-calling": 5,
  "maddening-darkness": 8, "booming-blade": 0, "green-flame-blade": 0, "lightning-lure": 0, "sword-burst": 0,
  "toll-the-dead": 0, "word-of-radiance": 0, "primal-savagery": 0, "infestation": 0, "mind-sliver": 0,
  "create-bonfire": 0, "frostbite": 0, "mold-earth": 0, "shape-water": 0, "thunderclap": 0, "absorb-elements": 1,
  "catapult": 1, "ice-knife": 1, "chaos-bolt": 1, "dissonant-whispers": 1, "chromatic-orb": 1, "earth-tremor": 1,
  "ray-of-sickness": 1, "tashas-caustic-brew": 1, "ceremony": 1, "cloud-of-daggers": 2, "dragons-breath": 2,
  "mind-spike": 2, "phantasmal-force": 2, "tashas-mind-whip": 2, "rimes-binding-ice": 2, "aganazzars-scorcher": 2,
  "maximilians-earthen-grasp": 2, "warding-wind": 2, "earthbind": 2, "tidal-wave": 3, "thunder-step": 3,
  "enemies-abound": 3, "tiny-servant": 3, "catnap": 3, "life-transference": 3, "summon-lesser-demons": 3,
  "melfs-minute-meteors": 3, "ashardalons-stride": 3, "summon-greater-demon": 4, "storm-sphere": 4,
  "vitriolic-sphere": 4, "watery-sphere": 4, "steel-wind-strike": 5, "wall-of-light": 5, "far-step": 5,
  "enervation": 5, "immolation": 5, "transmute-rock": 5, "mental-prison": 6, "scatter": 6, "soul-cage": 6,
  "tensers-transformation": 6, "crown-of-stars": 7, "power-word-pain": 7, "whirlwind": 7,
  "draconic-transformation": 7, "abi-dalzims-horrid-wilting": 8, "illusory-dragon": 8, "psychic-scream": 9,
  "blade-of-disaster": 9, "invulnerability": 9, "mass-polymorph": 9
};

const BUILTIN_SPELLS = [
  // Core built-in standards
  { name: "Hunter's Mark", levelTag: "Level 1", schoolTag: "Divination", classesTag: "Ranger", casting_time: "1 Bonus Action", range: "90 ft", duration: "Concentration, up to 1 hour", desc: "Mark quarry for extra 1d6 damage whenever you hit it with a weapon attack. You have advantage on Wisdom (Perception) and (Survival) checks to find it." },
  { name: "Shield", levelTag: "Level 1", schoolTag: "Abjuration", classesTag: "Sorcerer, Wizard", casting_time: "1 Reaction", range: "Self", duration: "1 round", desc: "Gain +5 bonus to AC until start of your next turn and take no magic missile damage." },
  { name: "Fireball", levelTag: "Level 3", schoolTag: "Evocation", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "150 ft", duration: "Instantaneous", desc: "A 20-foot radius burst of flame deals 8d6 fire damage on failed Dexterity save (half on success)." },
  { name: "Cure Wounds", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Bard, Cleric, Druid, Paladin, Ranger", casting_time: "1 Action", range: "Touch", duration: "Instantaneous", desc: "Restore 1d8 + spellcasting modifier hit points to a touched creature." },
  { name: "Misty Step", levelTag: "Level 2", schoolTag: "Conjuration", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Bonus Action", range: "Self", duration: "Instantaneous", desc: "Teleport up to 30 feet to an unoccupied space you can see." },
  { name: "Eldritch Blast", levelTag: "Cantrip", schoolTag: "Evocation", classesTag: "Warlock", casting_time: "1 Action", range: "120 ft", duration: "Instantaneous", desc: "A beam of crackling energy streaks toward a creature within range. Make a ranged spell attack against the target. On a hit, the target takes 1d10 force damage." },

  // Ranger signature spells (frequently missing from SRD)
  { name: "Hail of Thorns", levelTag: "Level 1", schoolTag: "Conjuration", classesTag: "Ranger", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "The next time you hit a creature with a ranged weapon attack before the spell ends, this spell creates a rain of thorns that sprouts from your weapon or ammunition. In addition to the normal effect of the attack, the target of the attack and each creature within 5 feet of it must make a Dexterity saving throw. A creature takes 1d10 piercing damage on a failed save, or half as much damage on a successful one.\n\nAt Higher Levels: When you cast this spell using a spell slot of 2nd level or higher, the damage increases by 1d10 for each slot level above 1st (to a maximum of 6d10)." },
  { name: "Ensnaring Strike", levelTag: "Level 1", schoolTag: "Conjuration", classesTag: "Ranger", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "The next time you hit a creature with a weapon attack, writhing thorny vines wrap around the target. It must succeed on a Strength saving throw or be restrained until the spell ends. A restrained creature takes 1d6 piercing damage at the start of each of its turns." },
  { name: "Zephyr Strike", levelTag: "Level 1", schoolTag: "Transmutation", classesTag: "Ranger", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "You move like the wind. Your movement doesn't provoke opportunity attacks. Once before the spell ends, you can give yourself advantage on one weapon attack roll on your turn. That attack deals an extra 1d8 force damage on a hit, and your walking speed increases by 30 feet until the end of that turn." },
  { name: "Cordon of Arrows", levelTag: "Level 2", schoolTag: "Transmutation", classesTag: "Ranger", casting_time: "1 Action", range: "5 ft", duration: "8 hours", desc: "You plant four pieces of nonmagical ammunition in the ground. Whenever a creature comes within 30 feet of them, one piece of ammunition flies to strike it: DC Dexterity save or take 1d6 piercing damage." },
  { name: "Healing Spirit", levelTag: "Level 2", schoolTag: "Conjuration", classesTag: "Druid, Ranger", casting_time: "1 Bonus Action", range: "60 ft", duration: "Concentration, up to 1 minute", desc: "Call forth a transparent nature spirit occupying a 5-foot cube. Whenever you or a creature you can see enters the spirit's space for the first time on a turn or starts its turn there, you can cause the spirit to restore 1d6 hit points to that creature." },
  { name: "Conjure Barrage", levelTag: "Level 3", schoolTag: "Conjuration", classesTag: "Ranger", casting_time: "1 Action", range: "Self (60-foot cone)", duration: "Instantaneous", desc: "You throw a nonmagical weapon or fire a piece of ammunition into the air to create a cone of identical weapons. Each creature in a 60-foot cone must make a Dexterity save, taking 3d8 damage on a fail, or half on a success." },
  { name: "Lightning Arrow", levelTag: "Level 3", schoolTag: "Transmutation", classesTag: "Ranger", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "The next time you make a ranged weapon attack, the ammunition transforms into a bolt of lightning. Make the attack roll as normal. The target takes 4d8 lightning damage on a hit, or half on a miss. Whether you hit or miss, each creature within 10 feet of the target must make a Dexterity save, taking 2d8 lightning damage on a fail, or half on a success." },
  { name: "Guardian of Nature", levelTag: "Level 4", schoolTag: "Transmutation", classesTag: "Druid, Ranger", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Transform into Primal Beast (walking speed +10 ft, darkvision 120 ft, advantage on STR attacks, melee attacks deal +1d6 force) or Great Tree (10 temp HP, advantage on CON saves, advantage on DEX and WIS attacks, 15-ft difficult terrain aura)." },
  { name: "Conjure Volley", levelTag: "Level 5", schoolTag: "Conjuration", classesTag: "Ranger", casting_time: "1 Action", range: "150 ft", duration: "Instantaneous", desc: "Launch a piece of ammunition into the air. Hundreds of duplicate arrows or blades rain down in a 40-foot radius, 20-foot-high cylinder. Each creature makes a Dexterity save: 8d8 damage on a failed save, or half on success." },
  { name: "Swift Quiver", levelTag: "Level 5", schoolTag: "Transmutation", classesTag: "Ranger", casting_time: "1 Bonus Action", range: "Touch", duration: "Concentration, up to 1 minute", desc: "Transmute your quiver to produce endless ammunition. On each of your turns until the spell ends, you can use a bonus action to make two attacks with a weapon that uses ammunition from the quiver." },
  { name: "Steel Wind Strike", levelTag: "Level 5", schoolTag: "Conjuration", classesTag: "Ranger, Wizard", casting_time: "1 Action", range: "30 ft", duration: "Instantaneous", desc: "Flourish the weapon used in the casting and then vanish to strike like the wind. Choose up to 5 creatures within 30 feet. Make a melee spell attack against each target. On a hit, a target takes 6d10 force damage. Then teleport to an unoccupied space within 5 feet of one target." },
  { name: "Wrath of Nature", levelTag: "Level 5", schoolTag: "Evocation", classesTag: "Druid, Ranger", casting_time: "1 Action", range: "120 ft", duration: "Concentration, up to 1 minute", desc: "Call out to the spirits of nature in a 60-foot cube. Grass and undergrowth become difficult terrain; trees lash out with branches for 4d6 slashing; roots trip for DEX save or prone; rocks strike for 3d8 bludgeoning." },

  // Paladin Smite Spells & Auras
  { name: "Compelled Duel", levelTag: "Level 1", schoolTag: "Enchantment", classesTag: "Paladin", casting_time: "1 Bonus Action", range: "30 ft", duration: "Concentration, up to 1 minute", desc: "Attempt to compel a creature into a duel. Target makes a Wisdom save or has disadvantage on attack rolls against anyone other than you, and must make a Wisdom save to move more than 30 feet away." },
  { name: "Searing Smite", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Paladin", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "The next time you hit a creature with a melee weapon attack, your weapon flares with white-hot intensity: extra 1d6 fire damage and ignites target. It takes 1d6 fire damage at the start of each turn until it passes a CON save." },
  { name: "Thunderous Smite", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Paladin", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Your weapon rings with thunder. The next time you hit with a melee weapon attack, deal an extra 2d6 thunder damage. The target must succeed on a Strength saving throw or be pushed 10 feet away and knocked prone." },
  { name: "Wrathful Smite", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Paladin", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "The next time you hit with a melee weapon attack, deal an extra 1d6 psychic damage. If the target is a creature, it must make a Wisdom saving throw or become frightened of you until the spell ends." },
  { name: "Blinding Smite", levelTag: "Level 3", schoolTag: "Evocation", classesTag: "Paladin", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "The next time you hit a creature with a melee weapon attack, your weapon flares with blinding light: extra 3d8 radiant damage and target is blinded until it succeeds on a Constitution save at the end of its turn." },
  { name: "Crusader's Mantle", levelTag: "Level 3", schoolTag: "Evocation", classesTag: "Paladin", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Holy power radiates from you in a 30-foot radius aura. You and any friendly creatures in the aura deal an extra 1d4 radiant damage when hitting with a weapon attack." },
  { name: "Aura of Vitality", levelTag: "Level 3", schoolTag: "Evocation", classesTag: "Cleric, Druid, Paladin", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Healing energy radiates in a 30-foot radius aura. On this turn and as a bonus action on subsequent turns, you can cause one creature in the aura to regain 2d6 hit points." },
  { name: "Staggering Smite", levelTag: "Level 4", schoolTag: "Evocation", classesTag: "Paladin", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "The next time you hit a creature with a melee weapon attack, deal an extra 4d6 psychic damage. Target must succeed on a Wisdom saving throw or have disadvantage on attack rolls and ability checks, and can't take reactions until the end of its next turn." },
  { name: "Aura of Life", levelTag: "Level 4", schoolTag: "Abjuration", classesTag: "Paladin", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Life-preserving energy radiates in a 30-foot aura. Living creatures in the aura have resistance to necrotic damage, max HP cannot be reduced, and regain 1 HP at the start of their turn if at 0 HP." },
  { name: "Aura of Purity", levelTag: "Level 4", schoolTag: "Abjuration", classesTag: "Paladin", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Purifying energy radiates in a 30-foot aura. Friendly creatures have resistance to poison damage and advantage on saving throws against being blinded, charmed, deafened, frightened, paralyzed, poisoned, and stunned." },
  { name: "Find Greater Steed", levelTag: "Level 4", schoolTag: "Conjuration", classesTag: "Paladin", casting_time: "10 Minutes", range: "30 ft", duration: "Instantaneous", desc: "Summon an otherworldly spirit that takes the form of a loyal steed: Griffon, Pegasus, Peryton, Dire Wolf, Rhinoceros, or Saber-toothed Tiger." },
  { name: "Banishing Smite", levelTag: "Level 5", schoolTag: "Abjuration", classesTag: "Paladin", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "The next time you hit a creature with a weapon attack, deal an extra 5d10 force damage. If this damage reduces the target to 50 hit points or fewer, you banish it to a harmless demiplane." },
  { name: "Circle of Power", levelTag: "Level 5", schoolTag: "Abjuration", classesTag: "Paladin, Wizard", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Divine energy radiates in a 30-foot radius aura. Friendly creatures have advantage on saving throws against spells and magical effects, and take no damage on a successful save against effects that deal half damage on a success." },
  { name: "Destructive Wave", levelTag: "Level 5", schoolTag: "Evocation", classesTag: "Paladin", casting_time: "1 Action", range: "Self (30-foot radius)", duration: "Instantaneous", desc: "Strike the ground with burst of divine power: 5d6 thunder damage and 5d6 radiant or necrotic damage, and knocked prone on a failed Constitution save (half damage on success)." },
  { name: "Holy Weapon", levelTag: "Level 5", schoolTag: "Evocation", classesTag: "Cleric, Paladin", casting_time: "1 Bonus Action", range: "Touch", duration: "Concentration, up to 1 hour", desc: "Imbue a weapon with holy radiance: it emits bright light and deals an extra 2d8 radiant damage on a hit. You can dismiss the spell as a bonus action to cause a flash of light dealing 4d8 radiant damage and blinding enemies." },
  { name: "Ceremony", levelTag: "Level 1", schoolTag: "Abjuration", classesTag: "Cleric, Paladin", casting_time: "1 Action (Ritual)", range: "Touch", duration: "Instantaneous", desc: "Perform one of several special rites: Atonement, Bless Water, Coming of Age, Dedication, Funeral Rite, Investiture, or Wedding." },

  // Warlock Signature Spells
  { name: "Armor of Agathys", levelTag: "Level 1", schoolTag: "Abjuration", classesTag: "Warlock", casting_time: "1 Action", range: "Self", duration: "1 hour", desc: "A protective spectral frost surrounds you. You gain 5 temporary hit points. If a creature hits you with a melee attack while you have these hit points, the creature takes 5 cold damage. Scales by 5 HP and 5 cold damage per slot level above 1st." },
  { name: "Arms of Hadar", levelTag: "Level 1", schoolTag: "Conjuration", classesTag: "Warlock", casting_time: "1 Action", range: "Self (10-foot radius)", duration: "Instantaneous", desc: "Tendrils of dark energy erupt from you. Each creature within 10 feet must make a Strength saving throw. On a failed save, a target takes 2d6 necrotic damage and can't take reactions until its next turn." },
  { name: "Hex", levelTag: "Level 1", schoolTag: "Enchantment", classesTag: "Warlock", casting_time: "1 Bonus Action", range: "90 ft", duration: "Concentration, up to 1 hour", desc: "Curse a creature within range. You deal an extra 1d6 necrotic damage to the target whenever you hit it with an attack. Also choose one ability: the target has disadvantage on ability checks made with that ability." },
  { name: "Witch Bolt", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "30 ft", duration: "Concentration, up to 1 minute", desc: "A beam of crackling blue energy streaks toward a target within range: 1d12 lightning damage on a hit. On each of your subsequent turns, you can use your action to deal 1d12 lightning damage to the target automatically." },
  { name: "Crown of Madness", levelTag: "Level 2", schoolTag: "Enchantment", classesTag: "Bard, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "120 ft", duration: "Concentration, up to 1 minute", desc: "One humanoid within range must succeed on a Wisdom save or become charmed by you. A twisted crown of jagged iron appears on its head, forcing it to use its action to make a melee attack against a creature you choose." },
  { name: "Shadow Blade", levelTag: "Level 2", schoolTag: "Illusion", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Weave threads of gloom to create a sword of solidified shadow. It is a simple melee weapon with finesse, light, and thrown (20/60). It deals 2d8 psychic damage. When attacking in dim light or darkness, you have advantage on the attack roll." },
  { name: "Hunger of Hadar", levelTag: "Level 3", schoolTag: "Conjuration", classesTag: "Warlock", casting_time: "1 Action", range: "150 ft", duration: "Concentration, up to 1 minute", desc: "Open a gateway to the dark void: 20-foot radius sphere of blackness and bitter cold. Blinds creatures; difficult terrain; 2d6 cold damage at start of turn, 2d6 acid at end of turn on DEX save." },
  { name: "Shadow of Moil", levelTag: "Level 4", schoolTag: "Necromancy", classesTag: "Warlock", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Flame-like shadows wreathe your body until the spell ends, causing you to become heavily obscured to others. You have resistance to radiant damage. Whenever a creature within 10 feet hits you with an attack, shadows lash out to deal 2d8 necrotic damage." },
  { name: "Sickening Radiance", levelTag: "Level 4", schoolTag: "Evocation", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "120 ft", duration: "Concentration, up to 10 minutes", desc: "Dim, greenish light spreads in a 30-foot sphere. Creatures in the area must succeed on a Constitution save or take 4d10 radiant damage, gain 1 level of exhaustion, and emit a dim green light that negates invisibility." },
  { name: "Synaptic Static", levelTag: "Level 5", schoolTag: "Enchantment", classesTag: "Bard, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "120 ft", duration: "Instantaneous", desc: "Cause psychic energy to erupt in a 20-foot radius sphere. Each creature makes an Intelligence saving throw: 8d6 psychic damage and its thoughts are muddied for 1 minute (subtract 1d6 from all attack rolls, ability checks, and Concentration saves)." },
  { name: "Danse Macabre", levelTag: "Level 5", schoolTag: "Necromancy", classesTag: "Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 hour", desc: "Animate up to 5 Small or Medium corpses as zombies or skeletons. Each undead adds your spellcasting ability modifier to its attack rolls and damage rolls." },
  { name: "Negative Energy Flood", levelTag: "Level 5", schoolTag: "Necromancy", classesTag: "Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Instantaneous", desc: "Send ribbons of negative energy at one creature: 5d12 necrotic damage on a failed Constitution save. A humanoid killed by this damage rises as a zombie under your control." },
  { name: "Infernal Calling", levelTag: "Level 5", schoolTag: "Conjuration", classesTag: "Warlock, Wizard", casting_time: "1 Minute", range: "90 ft", duration: "Concentration, up to 1 hour", desc: "Utter dark words summoning a devil of challenge rating 6 or lower (e.g. Barbed Devil, Bearded Devil) from the Nine Hells." },
  { name: "Maddening Darkness", levelTag: "Level 8", schoolTag: "Evocation", classesTag: "Warlock, Wizard", casting_time: "1 Action", range: "150 ft", duration: "Concentration, up to 10 minutes", desc: "Magical darkness spreads from a point in a 60-foot radius sphere filled with shrieks. Each creature starting its turn there takes 8d8 psychic damage on a failed Wisdom save (half on success)." },

  // Essential Cantrips
  { name: "Booming Blade", levelTag: "Cantrip", schoolTag: "Evocation", classesTag: "Artificer, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "Self (5-foot radius)", duration: "1 round", desc: "Brandish the weapon used in casting and make a melee weapon attack. On a hit, the target suffers normal effects and becomes sheathed in booming energy. If the target willingly moves 5 feet or more before your next turn, it takes 1d8 thunder damage. Scales at 5th, 11th, and 17th levels." },
  { name: "Green-Flame Blade", levelTag: "Cantrip", schoolTag: "Evocation", classesTag: "Artificer, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "Self (5-foot radius)", duration: "Instantaneous", desc: "Brandish a weapon and make a melee weapon attack. On a hit, target suffers normal effects, and green fire leaps to a second creature within 5 feet, dealing fire damage equal to your spellcasting ability modifier. Scales at 5th, 11th, and 17th levels." },
  { name: "Lightning Lure", levelTag: "Cantrip", schoolTag: "Evocation", classesTag: "Artificer, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "15 ft", duration: "Instantaneous", desc: "Create a lash of lightning energy. Target must succeed on a Strength saving throw or be pulled up to 10 feet straight toward you and take 1d8 lightning damage if within 5 feet of you." },
  { name: "Sword Burst", levelTag: "Cantrip", schoolTag: "Conjuration", classesTag: "Artificer, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "Self (5-foot radius)", duration: "Instantaneous", desc: "Create a momentary circle of spectral blades. Each creature within 5 feet must succeed on a Dexterity saving throw or take 1d6 force damage." },
  { name: "Toll the Dead", levelTag: "Cantrip", schoolTag: "Necromancy", classesTag: "Cleric, Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Instantaneous", desc: "Point at one creature within range. The sound of a dolorous bell fills the air. Target must succeed on a Wisdom saving throw or take 1d8 necrotic damage (or 1d12 necrotic damage if it is missing any of its hit points)." },
  { name: "Word of Radiance", levelTag: "Cantrip", schoolTag: "Evocation", classesTag: "Cleric", casting_time: "1 Action", range: "Self (5-foot radius)", duration: "Instantaneous", desc: "Utter a divine word. Each chosen creature in range must succeed on a Constitution saving throw or take 1d6 radiant damage." },
  { name: "Primal Savagery", levelTag: "Cantrip", schoolTag: "Transmutation", classesTag: "Druid", casting_time: "1 Action", range: "Self", duration: "Instantaneous", desc: "Your teeth or fingernails lengthen and sharpen with corrosive acid. Make a melee spell attack against one creature within 5 feet: 1d10 acid damage on a hit." },
  { name: "Infestation", levelTag: "Cantrip", schoolTag: "Conjuration", classesTag: "Druid, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "30 ft", duration: "Instantaneous", desc: "Cause a cloud of mites and fleas to appear on one creature: 1d6 poison damage on a failed Constitution save, and moves 5 feet in a random direction." },
  { name: "Mind Sliver", levelTag: "Cantrip", schoolTag: "Enchantment", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "1 round", desc: "Drive a disorienting spike of psychic energy into target's mind. Intelligence save or take 1d6 psychic damage and subtract 1d4 from the next saving throw it makes before the end of your next turn." },
  { name: "Create Bonfire", levelTag: "Cantrip", schoolTag: "Conjuration", classesTag: "Artificer, Druid, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 minute", desc: "Create a bonfire on ground filling a 5-foot cube. Any creature that enters the area for the first time on a turn or ends its turn there takes 1d8 fire damage on failed Dexterity save." },
  { name: "Frostbite", levelTag: "Cantrip", schoolTag: "Evocation", classesTag: "Artificer, Druid, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Instantaneous", desc: "Cause numbing frost to form on a creature: 1d6 cold damage and disadvantage on its next weapon attack roll before end of its next turn on failed Constitution save." },
  { name: "Mold Earth", levelTag: "Cantrip", schoolTag: "Transmutation", classesTag: "Druid, Sorcerer, Wizard", casting_time: "1 Action", range: "30 ft", duration: "Instantaneous or 1 hour", desc: "Excavate loose earth, cause dirt to become difficult terrain, or create shapes and colors on soil." },
  { name: "Shape Water", levelTag: "Cantrip", schoolTag: "Transmutation", classesTag: "Druid, Sorcerer, Wizard", casting_time: "1 Action", range: "30 ft", duration: "Instantaneous or 1 hour", desc: "Move, freeze, color, or shape an area of water up to a 5-foot cube." },
  { name: "Thunderclap", levelTag: "Cantrip", schoolTag: "Evocation", classesTag: "Artificer, Bard, Druid, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "Self (5-foot radius)", duration: "Instantaneous", desc: "Create a burst of thunderous sound audible out to 100 feet. Each creature within 5 feet must succeed on a Constitution save or take 1d6 thunder damage." },

  // Essential 1st-Level Spells
  { name: "Absorb Elements", levelTag: "Level 1", schoolTag: "Abjuration", classesTag: "Artificer, Druid, Ranger, Sorcerer, Wizard", casting_time: "1 Reaction", range: "Self", duration: "1 round", desc: "Trigger: You take acid, cold, fire, lightning, or thunder damage. You gain resistance to the triggering damage type until start of your next turn. Also, the first time you hit with a melee attack on your next turn, the target takes an extra 1d6 damage of the triggering type." },
  { name: "Catapult", levelTag: "Level 1", schoolTag: "Transmutation", classesTag: "Artificer, Sorcerer, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Instantaneous", desc: "Choose one object weighing 1 to 5 pounds within range. The object flies in a straight line up to 90 feet in a direction you choose before falling to the ground, stopping early if it impacts a solid surface. If the object would strike a creature, that creature must make a Dexterity saving throw: 3d8 bludgeoning damage on a failed save." },
  { name: "Ice Knife", levelTag: "Level 1", schoolTag: "Conjuration", classesTag: "Druid, Sorcerer, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Instantaneous", desc: "You create a shard of ice and fling it at one creature within range. Make a ranged spell attack against the target: 1d10 piercing damage on hit. Hit or miss, the shard explodes: 2d6 cold damage to target and creatures within 5 feet on failed Dexterity save." },
  { name: "Chaos Bolt", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Sorcerer", casting_time: "1 Action", range: "120 ft", duration: "Instantaneous", desc: "Hurl an undulating beam of chaotic energy: ranged spell attack for 2d8 + 1d6 damage of a type determined by the 2d8 (Acid, Cold, Fire, Force, Lightning, Poison, Psychic, or Thunder). If both d8s roll the same number, the bolt leaps to a new target." },
  { name: "Dissonant Whispers", levelTag: "Level 1", schoolTag: "Enchantment", classesTag: "Bard", casting_time: "1 Action", range: "60 ft", duration: "Instantaneous", desc: "Whisper a discordant melody audible only to one creature: 3d6 psychic damage and must immediately use its reaction to move as far away from you as its speed allows on a failed Wisdom save (half damage on success)." },
  { name: "Chromatic Orb", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "90 ft", duration: "Instantaneous", desc: "Hurl a 4-inch sphere of energy (acid, cold, fire, lightning, poison, or thunder) at a creature: 3d8 damage of chosen type on a ranged spell attack hit." },
  { name: "Earth Tremor", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Bard, Druid, Sorcerer, Wizard", casting_time: "1 Action", range: "Self (10-foot radius)", duration: "Instantaneous", desc: "Cause a tremor in the ground: each creature within 10 feet takes 1d6 bludgeoning damage and is knocked prone on a failed Dexterity save; ground becomes difficult terrain." },
  { name: "Ray of Sickness", levelTag: "Level 1", schoolTag: "Necromancy", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Instantaneous", desc: "A ray of sickening greenish energy lashes out: 2d8 poison damage on a ranged spell attack hit, and target must make a Constitution save or be poisoned until end of your next turn." },
  { name: "Tasha's Caustic Brew", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Artificer, Sorcerer, Wizard", casting_time: "1 Action", range: "Self (30-foot line)", duration: "Concentration, up to 1 minute", desc: "A stream of acid 30 feet long and 5 feet wide erupts from your hand. Each creature in the line is covered in acid on failed Dexterity save, taking 2d4 acid damage at the start of each of its turns until someone uses an action to scrape it off." },
  { name: "Snare", levelTag: "Level 1", schoolTag: "Abjuration", classesTag: "Artificer, Druid, Ranger, Wizard", casting_time: "1 Minute", range: "Touch", duration: "8 hours", desc: "Create an invisible magical trap in a 5-foot radius. When a Small, Medium, or Large creature steps inside, Dexterity save or hoisted upside down and restrained." },

  // Essential 2nd-Level Spells
  { name: "Cloud of Daggers", levelTag: "Level 2", schoolTag: "Conjuration", classesTag: "Bard, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 minute", desc: "Fill the air with spinning daggers in a 5-foot cube: 4d4 slashing damage when a creature enters the area or starts its turn there." },
  { name: "Dragon's Breath", levelTag: "Level 2", schoolTag: "Transmutation", classesTag: "Sorcerer, Wizard", casting_time: "1 Bonus Action", range: "Touch", duration: "Concentration, up to 1 minute", desc: "Touch a willing creature to imbue it with breath weapon (acid, cold, fire, lightning, or poison). Until the spell ends, the creature can use an action to exhale a 15-foot cone dealing 3d6 damage on a failed Dexterity save." },
  { name: "Mind Spike", levelTag: "Level 2", schoolTag: "Divination", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 hour", desc: "Drive a spike of psychic energy into target's mind: 3d8 psychic damage on a failed Wisdom save, and you always know the target's exact location until the spell ends." },
  { name: "Phantasmal Force", levelTag: "Level 2", schoolTag: "Illusion", classesTag: "Bard, Sorcerer, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 minute", desc: "Craft an illusion that takes root in target's mind on a failed Intelligence save. Target treats the phantasm as entirely real, taking 1d6 psychic damage per turn if phantasm is harmful." },
  { name: "Tasha's Mind Whip", levelTag: "Level 2", schoolTag: "Enchantment", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "90 ft", duration: "1 round", desc: "Lash target's mind with psychic energy: 3d6 psychic damage on a failed Intelligence save. Moreover, on its next turn it can take only an action, a bonus action, or move (choose one), and cannot take reactions." },
  { name: "Rime's Binding Ice", levelTag: "Level 2", schoolTag: "Evocation", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "Self (30-foot cone)", duration: "Instantaneous", desc: "Burst of cold radiates in a 30-foot cone: 3d8 cold damage on a failed Constitution save, and its speed is reduced to 0 until someone uses an action to break the ice." },
  { name: "Aganazzar's Scorcher", levelTag: "Level 2", schoolTag: "Evocation", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "30 ft", duration: "Instantaneous", desc: "A line of roaring flame 30 feet long and 5 feet wide emanates from you: 3d8 fire damage on a failed Dexterity save (half on success)." },
  { name: "Maximilian's Earthen Grasp", levelTag: "Level 2", schoolTag: "Transmutation", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "30 ft", duration: "Concentration, up to 1 minute", desc: "A Medium hand made of compacted soil rises: reaches out to grab one creature for 2d6 bludgeoning damage and restrains it on a failed Strength save." },
  { name: "Warding Wind", levelTag: "Level 2", schoolTag: "Evocation", classesTag: "Bard, Druid, Sorcerer, Wizard", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 10 minutes", desc: "A strong wind swirls around you in a 10-foot radius. Extinguishes small flames, deafens creatures in the area, imposes disadvantage on ranged weapon attacks through it, and creates difficult terrain." },
  { name: "Earthbind", levelTag: "Level 2", schoolTag: "Transmutation", classesTag: "Druid, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "300 ft", duration: "Concentration, up to 1 minute", desc: "Yellow strips of magical energy entwine a flying creature on a failed Strength save, pulling it toward the ground and reducing its flying speed to 0." },

  // Essential 3rd-Level Spells
  { name: "Tidal Wave", levelTag: "Level 3", schoolTag: "Conjuration", classesTag: "Druid, Sorcerer, Wizard", casting_time: "1 Action", range: "120 ft", duration: "Instantaneous", desc: "Conjure a wave of water: 4d8 bludgeoning damage and knocked prone on a failed Dexterity save; extinguishes nonmagical flames in its area." },
  { name: "Thunder Step", levelTag: "Level 3", schoolTag: "Conjuration", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "90 ft", duration: "Instantaneous", desc: "Teleport up to 90 feet to an unoccupied space. Each creature within 10 feet of the space you left takes 3d10 thunder damage on a failed Constitution save. You can bring along one willing creature." },
  { name: "Enemies Abound", levelTag: "Level 3", schoolTag: "Enchantment", classesTag: "Bard, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "120 ft", duration: "Concentration, up to 1 minute", desc: "Reach into target's mind: Intelligence save or target loses the ability to distinguish friend from foe, regarding all creatures as enemies and targeting randomly." },
  { name: "Tiny Servant", levelTag: "Level 3", schoolTag: "Transmutation", classesTag: "Artificer, Wizard", casting_time: "1 Minute", range: "Touch", duration: "8 hours", desc: "Touch a Tiny nonmagical object to bring it to life as an animated servant following your mental commands." },
  { name: "Catnap", levelTag: "Level 3", schoolTag: "Enchantment", classesTag: "Artificer, Bard, Sorcerer, Wizard", casting_time: "1 Action", range: "30 ft", duration: "10 minutes", desc: "Up to 3 willing creatures fall into a refreshing sleep for 10 minutes, gaining all benefits of a short rest upon waking." },
  { name: "Life Transference", levelTag: "Level 3", schoolTag: "Necromancy", classesTag: "Cleric, Wizard", casting_time: "1 Action", range: "30 ft", duration: "Instantaneous", desc: "Sacrifice your vitality: take 4d8 necrotic damage (cannot be reduced) and heal one creature within range for twice the necrotic damage taken." },
  { name: "Summon Lesser Demons", levelTag: "Level 3", schoolTag: "Conjuration", classesTag: "Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 hour", desc: "Utter dark words to summon demons (e.g. 8 dretches or 2 quasits) that attack the nearest non-demon each round." },
  { name: "Melf's Minute Meteors", levelTag: "Level 3", schoolTag: "Evocation", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 10 minutes", desc: "Create 6 tiny meteors orbiting your head. Send up to 2 meteors as a bonus action to detonate within 120 feet for 2d6 fire damage each." },
  { name: "Ashardalon's Stride", levelTag: "Level 3", schoolTag: "Transmutation", classesTag: "Artificer, Ranger, Sorcerer, Wizard", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Speed increases by 20 feet and movement does not provoke opportunity attacks. Whenever you move within 5 feet of a creature, it takes 1d6 fire damage." },

  // Essential 4th & 5th-Level Spells
  { name: "Summon Greater Demon", levelTag: "Level 4", schoolTag: "Conjuration", classesTag: "Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 hour", desc: "Summon a demon of challenge rating 5 or lower (e.g. Barlgura, Shadow Demon). Requires Charisma save each turn to obey commands." },
  { name: "Storm Sphere", levelTag: "Level 4", schoolTag: "Evocation", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "150 ft", duration: "Concentration, up to 1 minute", desc: "20-foot radius sphere of howling wind: 2d6 bludgeoning damage on failed Strength save; use a bonus action on each turn to zap a target within 60 feet for 4d6 lightning." },
  { name: "Vitriolic Sphere", levelTag: "Level 4", schoolTag: "Evocation", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "150 ft", duration: "Instantaneous", desc: "A glowing ball of emerald acid explodes in a 20-foot radius: 10d4 acid damage immediately plus 5d4 acid damage at end of its next turn on a failed Dexterity save." },
  { name: "Watery Sphere", levelTag: "Level 4", schoolTag: "Conjuration", classesTag: "Druid, Sorcerer, Wizard", casting_time: "1 Action", range: "90 ft", duration: "Concentration, up to 1 minute", desc: "Conjure a 5-foot radius sphere of water that can trap up to 4 Medium creatures on a failed Strength save." },
  { name: "Wall of Light", levelTag: "Level 5", schoolTag: "Evocation", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "120 ft", duration: "Concentration, up to 10 minutes", desc: "A shimmering wall of radiant light up to 60 feet long: blinds creatures on failed Constitution save; can fire rays of radiant light for 4d8 damage." },
  { name: "Far Step", levelTag: "Level 5", schoolTag: "Conjuration", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Teleport up to 60 feet. On each subsequent turn as a bonus action, you can teleport up to 60 feet again." },
  { name: "Enervation", levelTag: "Level 5", schoolTag: "Necromancy", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 minute", desc: "A black tendril of inky darkness drains life: 4d8 necrotic damage on failed Dexterity save, and you regain hit points equal to half the necrotic damage." },
  { name: "Immolation", levelTag: "Level 5", schoolTag: "Evocation", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "90 ft", duration: "Concentration, up to 1 minute", desc: "Engulf a creature in flames: 8d6 fire damage on failed Dexterity save, plus 4d6 fire damage at end of each of its turns until it makes a save." },
  { name: "Transmute Rock", levelTag: "Level 5", schoolTag: "Transmutation", classesTag: "Artificer, Druid, Wizard", casting_time: "1 Action", range: "120 ft", duration: "Instantaneous", desc: "Transmute rock into mud (40-foot cube difficult terrain, restrains creatures) or mud into rock." },

  // Essential 6th-9th Level Spells
  { name: "Mental Prison", levelTag: "Level 6", schoolTag: "Illusion", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 minute", desc: "Trap target in a hallucinatory mental prison: 5d10 psychic damage on failed Intelligence save. If the target moves out of the prison, it takes 10d10 psychic damage." },
  { name: "Scatter", levelTag: "Level 6", schoolTag: "Conjuration", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "30 ft", duration: "Instantaneous", desc: "Air quivers around up to 5 creatures: teleport each target up to 120 feet to unoccupied spaces you can see." },
  { name: "Soul Cage", levelTag: "Level 6", schoolTag: "Necromancy", classesTag: "Warlock, Wizard", casting_time: "1 Reaction", range: "60 ft", duration: "8 hours", desc: "Snatch the soul of a humanoid that dies within 60 feet into a tiny silver cage. Exploit the soul up to 6 times to heal, gain advantage, or ask questions." },
  { name: "Tenser's Transformation", levelTag: "Level 6", schoolTag: "Transmutation", classesTag: "Wizard", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 10 minutes", desc: "Endow yourself with martial prowess: 50 temporary hit points, advantage on attack rolls with simple and martial weapons, +2d12 force damage on weapon hits." },
  { name: "Crown of Stars", levelTag: "Level 7", schoolTag: "Evocation", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "Self", duration: "1 hour", desc: "7 star-like motes orbit your head. Use a bonus action on each turn to shoot a mote dealing 4d12 radiant damage on a ranged spell attack." },
  { name: "Power Word Pain", levelTag: "Level 7", schoolTag: "Enchantment", classesTag: "Bard, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Instantaneous", desc: "Speak a word of power: if target has 100 HP or fewer, speed is capped at 10 feet, disadvantage on attacks and saves, and must pass a Constitution save to cast spells." },
  { name: "Whirlwind", levelTag: "Level 7", schoolTag: "Evocation", classesTag: "Druid, Sorcerer, Wizard", casting_time: "1 Action", range: "300 ft", duration: "Concentration, up to 1 minute", desc: "Whirlwind 10-ft radius, 30 ft high: 10d6 bludgeoning damage and sucks creatures inside on failed Dexterity save." },
  { name: "Draconic Transformation", levelTag: "Level 7", schoolTag: "Transmutation", classesTag: "Druid, Sorcerer, Wizard", casting_time: "1 Bonus Action", range: "Self", duration: "Concentration, up to 1 minute", desc: "Gain blindsight 30 ft, 60 ft fly speed, and use bonus action to exhale 60-foot cone of force dealing 6d8 force damage." },
  { name: "Abi-Dalzim's Horrid Wilting", levelTag: "Level 8", schoolTag: "Necromancy", classesTag: "Sorcerer, Wizard", casting_time: "1 Action", range: "150 ft", duration: "Instantaneous", desc: "Draw moisture from every creature in a 30-foot cube: 10d8 necrotic damage on failed Constitution save (half on success)." },
  { name: "Illusory Dragon", levelTag: "Level 8", schoolTag: "Illusion", classesTag: "Wizard", casting_time: "1 Action", range: "120 ft", duration: "Concentration, up to 1 minute", desc: "Summon a shadow dragon: frightens creatures within 30 feet, and exhales a 60-foot cone dealing 7d6 damage of chosen energy type." },
  { name: "Psychic Scream", levelTag: "Level 9", schoolTag: "Enchantment", classesTag: "Bard, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "90 ft", duration: "Instantaneous", desc: "Blast the minds of up to 10 creatures: 14d6 psychic damage and stunned on failed Intelligence save. If a target dies, its head explodes." },
  { name: "Blade of Disaster", levelTag: "Level 9", schoolTag: "Conjuration", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Bonus Action", range: "60 ft", duration: "Concentration, up to 1 minute", desc: "Create a planar blade: make 2 melee spell attacks for 4d12 force each, crits on 18-20 for 12d12 force." },
  { name: "Invulnerability", levelTag: "Level 9", schoolTag: "Abjuration", classesTag: "Wizard", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 10 minutes", desc: "You are immune to all damage until the spell ends." },
  { name: "Mass Polymorph", levelTag: "Level 9", schoolTag: "Transmutation", classesTag: "Bard, Sorcerer, Wizard", casting_time: "1 Action", range: "120 ft", duration: "Concentration, up to 1 hour", desc: "Transform up to 10 creatures into beasts of challenge rating equal to their level or lower." },

  // Subclass expanded and core spell staples for offline and instant wizard lookup
  { name: "Disguise Self", levelTag: "Level 1", schoolTag: "Illusion", classesTag: "Artificer, Bard, Sorcerer, Wizard", casting_time: "1 Action", range: "Self", duration: "1 hour", desc: "Make yourself and your carried gear look different until the spell ends (Investigation vs Spell Save DC to discern)." },
  { name: "Rope Trick", levelTag: "Level 2", schoolTag: "Transmutation", classesTag: "Artificer, Wizard", casting_time: "1 Action", range: "Touch", duration: "1 hour", desc: "A 60-foot length of rope rises into the air and opens an invisible extradimensional space holding up to 8 Medium or smaller creatures." },
  { name: "Fear", levelTag: "Level 3", schoolTag: "Illusion", classesTag: "Bard, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "Self (30-foot cone)", duration: "Concentration, up to 1 minute", desc: "Creatures in a 30-foot cone must pass a Wisdom save or drop what they are holding, become frightened, and Dash away each turn." },
  { name: "Greater Invisibility", levelTag: "Level 4", schoolTag: "Illusion", classesTag: "Bard, Sorcerer, Wizard", casting_time: "1 Action", range: "Touch", duration: "Concentration, up to 1 minute", desc: "You or a creature you touch becomes invisible until the spell ends, even while attacking or casting spells." },
  { name: "Seeming", levelTag: "Level 5", schoolTag: "Illusion", classesTag: "Bard, Sorcerer, Wizard", casting_time: "1 Action", range: "30 ft", duration: "8 hours", desc: "Disguise the appearance of any number of creatures you can see within range for 8 hours (CHA save for unwilling targets)." },
  { name: "Faerie Fire", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Artificer, Bard, Druid", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 minute", desc: "Outline creatures in a 20-foot cube with light on failed DEX saves; attacks against affected creatures have advantage and they cannot benefit from invisibility." },
  { name: "Mage Hand", levelTag: "Cantrip", schoolTag: "Conjuration", classesTag: "Artificer, Bard, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "30 ft", duration: "1 minute", desc: "Create a spectral floating hand that manipulates objects, opens unlocked doors, or carries up to 10 pounds within 30 feet." },
  { name: "Web", levelTag: "Level 2", schoolTag: "Conjuration", classesTag: "Artificer, Sorcerer, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 hour", desc: "Conjure a 20-foot cube of sticky webs that creates difficult terrain and restrains creatures on a failed Dexterity save." },
  { name: "Gaseous Form", levelTag: "Level 3", schoolTag: "Transmutation", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "Touch", duration: "Concentration, up to 1 hour", desc: "Transform a willing creature into a misty cloud with 10-ft fly speed, resistance to nonmagical damage, and ability to pass through small openings." },
  { name: "Arcane Eye", levelTag: "Level 4", schoolTag: "Divination", classesTag: "Artificer, Wizard", casting_time: "1 Action", range: "30 ft", duration: "Concentration, up to 1 hour", desc: "Create an invisible magical eye with 30-ft darkvision that moves 30 feet per turn and relays vision to you." },
  { name: "Insect Plague", levelTag: "Level 5", schoolTag: "Conjuration", classesTag: "Cleric, Druid, Sorcerer", casting_time: "1 Action", range: "300 ft", duration: "Concentration, up to 10 minutes", desc: "Swarming locusts fill a 20-foot radius sphere, lightly obscuring it and dealing 4d10 piercing damage on a failed CON save." },
  { name: "Charm Person", levelTag: "Level 1", schoolTag: "Enchantment", classesTag: "Bard, Druid, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "30 ft", duration: "1 hour", desc: "Attempt to charm a humanoid within range on a failed Wisdom save (advantage if fighting you)." },
  { name: "Dispel Magic", levelTag: "Level 3", schoolTag: "Abjuration", classesTag: "Artificer, Bard, Cleric, Druid, Paladin, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "120 ft", duration: "Instantaneous", desc: "End spells of 3rd level or lower on a target automatically, or make a spellcasting ability check (DC 10 + spell level) for higher-level spells." },
  { name: "Dimension Door", levelTag: "Level 4", schoolTag: "Conjuration", classesTag: "Bard, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "500 ft", duration: "Instantaneous", desc: "Teleport yourself and one willing creature of your size or smaller up to 500 feet to any spot you can visualize." },
  { name: "Mislead", levelTag: "Level 5", schoolTag: "Illusion", classesTag: "Bard, Wizard", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 1 hour", desc: "Become invisible while an illusory double appears where you are standing; see and hear through the double." },
  { name: "Protection from Evil and Good", levelTag: "Level 1", schoolTag: "Abjuration", classesTag: "Cleric, Paladin, Warlock, Wizard", casting_time: "1 Action", range: "Touch", duration: "Concentration, up to 10 minutes", desc: "Aberrations, celestials, elementals, fey, fiends, and undead have disadvantage on attacks against the target and cannot charm, frighten, or possess it." },
  { name: "Haste", levelTag: "Level 3", schoolTag: "Transmutation", classesTag: "Artificer, Sorcerer, Wizard", casting_time: "1 Action", range: "30 ft", duration: "Concentration, up to 1 minute", desc: "Double a willing creature's speed, grant +2 AC, advantage on DEX saves, and an extra action each turn (1 attack, Dash, Disengage, Hide, or Use an Object)." },
  { name: "Banishment", levelTag: "Level 4", schoolTag: "Abjuration", classesTag: "Cleric, Paladin, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "60 ft", duration: "Concentration, up to 1 minute", desc: "Send one creature to another plane on a failed Charisma save; extraplanar creatures remain banished if concentration holds for 1 minute." },
  { name: "Teleportation Circle", levelTag: "Level 5", schoolTag: "Conjuration", classesTag: "Bard, Sorcerer, Wizard", casting_time: "1 Minute", range: "10 ft", duration: "1 round", desc: "Draw a 10-foot circle linking to a known permanent teleportation circle on the same plane of existence." },
  { name: "Zone of Truth", levelTag: "Level 2", schoolTag: "Enchantment", classesTag: "Bard, Cleric, Paladin", casting_time: "1 Action", range: "60 ft", duration: "10 minutes", desc: "Creatures in a 15-foot radius sphere that fail a Charisma save cannot speak a deliberate lie while inside." },
  { name: "Magic Circle", levelTag: "Level 3", schoolTag: "Abjuration", classesTag: "Cleric, Paladin, Warlock, Wizard", casting_time: "1 Minute", range: "10 ft", duration: "1 hour", desc: "Create a 10-foot radius ward against celestials, elementals, fey, fiends, or undead." },
  { name: "Hold Monster", levelTag: "Level 5", schoolTag: "Enchantment", classesTag: "Bard, Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "90 ft", duration: "Concentration, up to 1 minute", desc: "Paralyze a creature within range on a failed Wisdom saving throw (repeats save at end of each turn)." },
  { name: "Bless", levelTag: "Level 1", schoolTag: "Enchantment", classesTag: "Cleric, Paladin", casting_time: "1 Action", range: "30 ft", duration: "Concentration, up to 1 minute", desc: "Up to three creatures add 1d4 to every attack roll and saving throw until the spell ends." },
  { name: "Guiding Bolt", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Cleric", casting_time: "1 Action", range: "120 ft", duration: "1 round", desc: "Ranged spell attack dealing 4d6 radiant damage; the next attack roll against the target before the end of your next turn has advantage." },
  { name: "Healing Word", levelTag: "Level 1", schoolTag: "Evocation", classesTag: "Bard, Cleric, Druid", casting_time: "1 Bonus Action", range: "60 ft", duration: "Instantaneous", desc: "A creature of your choice within range regains 1d4 + your spellcasting ability modifier hit points." },
  { name: "Command", levelTag: "Level 1", schoolTag: "Enchantment", classesTag: "Cleric, Paladin", casting_time: "1 Action", range: "60 ft", duration: "1 round", desc: "Speak a one-word command (Approach, Drop, Flee, Grovel, Halt); target obeys on its next turn on a failed Wisdom save." },
  { name: "Mirror Image", levelTag: "Level 2", schoolTag: "Illusion", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Action", range: "Self", duration: "1 minute", desc: "Create three illusory duplicates in your space that can intercept incoming attacks." },
  { name: "Pass without Trace", levelTag: "Level 2", schoolTag: "Abjuration", classesTag: "Druid, Ranger", casting_time: "1 Action", range: "Self", duration: "Concentration, up to 1 hour", desc: "You and chosen allies within 30 feet gain a +10 bonus to Stealth checks and leave no tracks." },
  { name: "Spirit Guardians", levelTag: "Level 3", schoolTag: "Conjuration", classesTag: "Cleric", casting_time: "1 Action", range: "Self (15-foot radius)", duration: "Concentration, up to 10 minutes", desc: "Spectral spirits halve enemy speed in a 15-foot radius and deal 3d8 radiant or necrotic damage on a failed Wisdom save." },
  { name: "Counterspell", levelTag: "Level 3", schoolTag: "Abjuration", classesTag: "Sorcerer, Warlock, Wizard", casting_time: "1 Reaction", range: "60 ft", duration: "Instantaneous", desc: "Interrupt a creature casting a spell within 60 feet; spells of 3rd level or lower fail automatically." },
  { name: "Revivify", levelTag: "Level 3", schoolTag: "Necromancy", classesTag: "Artificer, Cleric, Paladin", casting_time: "1 Action", range: "Touch", duration: "Instantaneous", desc: "Touch a creature that died within the last minute to return it to life with 1 hit point (consumes 300 gp diamonds)." },
  { name: "Elemental Weapon", levelTag: "Level 3", schoolTag: "Transmutation", classesTag: "Artificer, Druid, Paladin, Ranger", casting_time: "1 Action", range: "Touch", duration: "Concentration, up to 1 hour", desc: "A nonmagical weapon becomes magic with +1 to attack rolls and +1d4 acid, cold, fire, lightning, or thunder damage." },
  { name: "Summon Aberration", levelTag: "Level 4", schoolTag: "Conjuration", classesTag: "Warlock, Wizard", casting_time: "1 Action", range: "90 ft", duration: "Concentration, up to 1 hour", desc: "Call forth an aberrant spirit (Beholderkin, Slaad, or Star Spawn) that obeys your commands." },
  { name: "Summon Construct", levelTag: "Level 4", schoolTag: "Conjuration", classesTag: "Artificer, Wizard", casting_time: "1 Action", range: "90 ft", duration: "Concentration, up to 1 hour", desc: "Call forth a construct spirit (Clay, Metal, or Stone) that obeys your commands." },
  { name: "Summon Elemental", levelTag: "Level 4", schoolTag: "Conjuration", classesTag: "Druid, Ranger, Wizard", casting_time: "1 Action", range: "90 ft", duration: "Concentration, up to 1 hour", desc: "Call forth an elemental spirit (Air, Earth, Fire, or Water) that obeys your commands." }
];

const BUILTIN_TRAITS = [
  { name: "Action Surge", classes: ["Fighter"], type: "Class Feature", desc: "Take one additional action on your turn once per short or long rest." },
  { name: "Second Wind", classes: ["Fighter"], type: "Class Feature", desc: "Regain 1d10 + fighter level hit points as a bonus action once per short or long rest." },
  { name: "Sneak Attack", classes: ["Rogue"], type: "Class Feature", desc: "Deal extra damage once per turn with advantage or adjacent ally." },
  { name: "Cunning Action", classes: ["Rogue"], type: "Class Feature", desc: "Take a bonus action on each turn to Dash, Disengage, or Hide." },
  { name: "Rage", classes: ["Barbarian"], type: "Class Feature", desc: "Enter a rage for advantage on Strength checks, weapon damage bonus, and physical resistance." },
  { name: "Reckless Attack", classes: ["Barbarian"], type: "Class Feature", desc: "Gain advantage on melee weapon attack rolls using Strength during your turn." },
  { name: "Divine Smite", classes: ["Paladin"], type: "Class Feature", desc: "Expending a spell slot deals radiant damage to a struck creature." },
  { name: "Lay on Hands", classes: ["Paladin"], type: "Class Feature", desc: "Pool of healing power replenishing on long rest (5 × paladin level)." },
  { name: "Wild Shape", classes: ["Druid"], type: "Class Feature", desc: "Magically assume the shape of a beast you have seen before." },
  { name: "Bardic Inspiration", classes: ["Bard"], type: "Class Feature", desc: "Add an inspiration die to an ability check, attack roll, or saving throw." },
  { name: "Ki / Flurry of Blows", classes: ["Monk"], type: "Class Feature", desc: "Harness martial energy to make extra unarmed strikes or dodge." },
  { name: "Font of Magic", classes: ["Sorcerer"], type: "Class Feature", desc: "Metamagic and sorcery points to alter or create spell slots." },
  { name: "Eldritch Invocations", classes: ["Warlock"], type: "Class Feature", desc: "Occult lore fragments that bestow permanent magical abilities." },
  { name: "Darkvision", races: ["Elf", "Dwarf", "Tiefling", "Gnome", "Half-Orc"], type: "Racial Trait", desc: "See in dim light within 60 feet as if it were bright light, and in darkness as if dim light." },
  { name: "Fey Ancestry", races: ["Elf", "Half-Elf"], type: "Racial Trait", desc: "Advantage on saving throws against being charmed, and magic cannot put you to sleep." },
  { name: "Dwarven Resilience", races: ["Dwarf"], type: "Racial Trait", desc: "Advantage on saving throws against poison, and resistance against poison damage." },
  { name: "Lucky", type: "Feat", desc: "You have 3 luck points per long rest. Whenever you make an attack roll, an ability check, or a saving throw, you can spend one luck point to roll an additional d20." },
  { name: "War Caster", type: "Feat", desc: "You have advantage on Constitution saving throws that you make to maintain your concentration on a spell when you take damage." },
  { name: "Great Weapon Master", type: "Feat", desc: "Before you make a melee attack with a heavy weapon that you are proficient with, you can choose to take a -5 penalty to the attack roll to add +10 to the attack's damage." },
  { name: "Sharpshooter", type: "Feat", desc: "Attacking at long range doesn't impose disadvantage. Before making an attack with a ranged weapon, you can take a -5 penalty to hit for +10 damage." }
];

/* ==========================================================================
   UTILITIES, OS DETECTION & HELPERS
   ========================================================================== */

function detectOSAndSetShortcut() {
  const kbdEl = document.getElementById("quickActionShortcutKbd");
  const btnEl = document.getElementById("commandPaletteBtn");
  if (!kbdEl) return;

  const isTouchOnly = window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  if (isTouchOnly) {
    kbdEl.style.display = "none";
    return;
  }

  const platform = (navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || "").toLowerCase();
  const isMac = platform.includes("mac") || platform.includes("iphone") || platform.includes("ipad");
  const shortcutText = isMac ? "Cmd+K" : "Ctrl+K";

  kbdEl.textContent = shortcutText;
  if (btnEl) btnEl.title = `Quick Search (${shortcutText})`;
}

function escapeHtml(str) {
  if (typeof str !== "string") return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const LARGE_TEXT_STORAGE_KEY = "codex_large_note_text_v1";
const ALLOWED_RT_SPAN_CLASSES = new Set(["rt-highlight", "rt-text-lg"]);
const UNSAFE_RT_DROP_TAGS = new Set(["script", "style", "iframe", "object", "embed", "svg", "noscript"]);

const RICH_TAG_RE = /<\/?(strong|b|em|i|u|s|strike|del|ul|ol|li|span|br|p|div)\b/i;

function sanitizeRichTextHtml(raw, singleLine = false) {
  if (raw === null || raw === undefined) return "";
  const tpl = document.createElement("template");
  tpl.innerHTML = String(raw);

  const cleanNode = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = singleLine ? (node.textContent || "").replace(/\r?\n/g, " ") : (node.textContent || "");
      return escapeHtml(text);
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const tag = node.tagName.toLowerCase();
    if (UNSAFE_RT_DROP_TAGS.has(tag)) return "";
    const inner = Array.from(node.childNodes).map(cleanNode).join("");
    if (tag === "br") return singleLine ? " " : "<br>";
    if (tag === "b" || tag === "strong") return inner ? `<strong>${inner}</strong>` : "";
    if (tag === "i" || tag === "em") return inner ? `<em>${inner}</em>` : "";
    if (tag === "u") return inner ? `<u>${inner}</u>` : "";
    if (tag === "s" || tag === "strike" || tag === "del") return inner ? `<s>${inner}</s>` : "";
    if (tag === "ul" || tag === "ol" || tag === "li") {
      if (singleLine) return inner ? `${tag === "li" ? " " : ""}${inner}` : "";
      return inner ? `<${tag}>${inner}</${tag}>` : "";
    }
    if (tag === "span") {
      const safeClasses = Array.from(node.classList || []).filter((c) => ALLOWED_RT_SPAN_CLASSES.has(c));
      if (!inner) return "";
      return safeClasses.length > 0 ? `<span class="${safeClasses.join(" ")}">${inner}</span>` : inner;
    }
    if (tag === "p" || tag === "div") {
      if (singleLine) return inner ? ` ${inner}` : "";
      return inner ? `<div>${inner}</div>` : "<br>";
    }
    return inner;
  };

  let cleaned = Array.from(tpl.content.childNodes).map(cleanNode).join("");
  if (singleLine) {
    cleaned = cleaned.replace(/(<br>|<div>|<\/div>)/gi, " ").replace(/^\s+|\s+$/g, "");
    return cleaned;
  }
  cleaned = cleaned.replace(/^(<br>)+|(<br>)+$/g, (m) => (m === "<br>" ? "" : m));
  if (cleaned === "<br>" || cleaned === "<div><br></div>") return "";
  return cleaned;
}

function stripRichHtmlToPlainText(raw) {
  if (raw === null || raw === undefined) return "";
  const str = String(raw);
  if (!str) return "";
  if (!RICH_TAG_RE.test(str)) {
    return str.replace(/\r?\n/g, " ").trim();
  }
  const safeHtml = sanitizeRichTextHtml(str, false).replace(/<br\s*\/?>/gi, " ").replace(/<\/(div|p|li)>/gi, " ");
  const tpl = document.createElement("template");
  tpl.innerHTML = safeHtml;
  return (tpl.content.textContent || "").replace(/\s+/g, " ").trim();
}

function formatRichTextForDisplay(raw, singleLine = false) {
  if (raw === null || raw === undefined) return "";
  const str = String(raw);
  if (!str) return "";
  if (RICH_TAG_RE.test(str)) {
    return sanitizeRichTextHtml(str, singleLine);
  }
  if (singleLine) {
    return escapeHtml(str.replace(/\r?\n/g, " "));
  }
  return escapeHtml(str).replace(/\r?\n/g, "<br>");
}

function getFieldInputValue(el) {
  if (!el) return "";
  if (el.dataset && el.dataset.richEditor === "true") {
    return sanitizeRichTextHtml(el.innerHTML, el.dataset.singleLine === "true");
  }
  return el.value;
}

function getPlainTextFieldValue(el) {
  if (!el) return "";
  if (el.dataset && el.dataset.richEditor === "true") {
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  }
  return (el.value || "").trim();
}

function setFieldInputValue(el, val) {
  if (!el) return;
  if (el.dataset && el.dataset.richEditor === "true") {
    el.innerHTML = formatRichTextForDisplay(val, el.dataset.singleLine === "true");
  } else {
    el.value = val ?? "";
  }
}

function applyLargeTextPreference(isLarge) {
  document.body.classList.toggle("large-note-text", !!isLarge);
  const btn = document.getElementById("textSizeToggleBtn");
  if (btn) {
    btn.classList.toggle("active", !!isLarge);
    btn.setAttribute("aria-pressed", isLarge ? "true" : "false");
    btn.textContent = isLarge ? "Aa-" : "Aa+";
  }
  try {
    localStorage.setItem(LARGE_TEXT_STORAGE_KEY, isLarge ? "true" : "false");
  } catch (e) {}
}

let activeRichTextEditor = null;
let richToolbarRafId = null;
let richTextControlsInitialized = false;

function hideRichTextToolbar() {
  if (richToolbarRafId) {
    cancelAnimationFrame(richToolbarRafId);
    richToolbarRafId = null;
  }
  const toolbar = document.getElementById("richTextFloatingToolbar");
  if (toolbar) toolbar.style.display = "none";
  activeRichTextEditor = null;
}

function getEligibleRichEditorForSelection(sel) {
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const selectedText = sel.toString();
  if (!selectedText || !selectedText.trim()) return null;

  const range = sel.getRangeAt(0);
  const startEl = range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
  const endEl = range.endContainer.nodeType === Node.ELEMENT_NODE ? range.endContainer : range.endContainer.parentElement;
  if (!startEl || !endEl) return null;

  const startEditor = startEl.closest('[data-rich-editor="true"]');
  const endEditor = endEl.closest('[data-rich-editor="true"]');
  if (!startEditor || startEditor !== endEditor || !startEditor.isContentEditable) return null;
  if (startEditor.getClientRects().length === 0) return null;
  return startEditor;
}

function selectionHasSpanClass(editor, className) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return false;
  const range = sel.getRangeAt(0);
  const anchorEl = sel.anchorNode?.nodeType === Node.ELEMENT_NODE ? sel.anchorNode : sel.anchorNode?.parentElement;
  if (anchorEl) {
    const match = anchorEl.closest(`span.${className}`);
    if (match && editor.contains(match)) return true;
  }
  const spans = editor.querySelectorAll(`span.${className}`);
  for (const sp of spans) {
    if (typeof range.intersectsNode === "function" && range.intersectsNode(sp)) return true;
  }
  return false;
}

function selectionHasInlineTag(editor, tagNames) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return false;
  const range = sel.getRangeAt(0);
  const selector = tagNames.join(", ");
  const anchorEl = sel.anchorNode?.nodeType === Node.ELEMENT_NODE ? sel.anchorNode : sel.anchorNode?.parentElement;
  if (anchorEl) {
    const match = anchorEl.closest(selector);
    if (match && editor.contains(match)) return true;
  }
  for (const el of editor.querySelectorAll(selector)) {
    if (typeof range.intersectsNode === "function" && range.intersectsNode(el)) return true;
  }
  return false;
}

function toggleSelectionInlineTag(editor, tagNames, primaryTag) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
  const range = sel.getRangeAt(0);
  const selector = tagNames.join(", ");

  const anchorEl = range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
    ? range.commonAncestorContainer
    : range.commonAncestorContainer.parentElement;
  const existingWrap = anchorEl?.closest(selector);
  if (existingWrap && editor.contains(existingWrap)) {
    const firstNode = existingWrap.firstChild;
    const lastNode = existingWrap.lastChild;
    unwrapElementPreservingChildren(existingWrap);
    if (firstNode && lastNode) {
      const nextRange = document.createRange();
      nextRange.setStartBefore(firstNode);
      nextRange.setEndAfter(lastNode);
      sel.removeAllRanges();
      sel.addRange(nextRange);
    }
    return;
  }

  const fragment = range.extractContents();
  fragment.querySelectorAll(selector).forEach(unwrapElementPreservingChildren);
  const wrapper = document.createElement(primaryTag);
  wrapper.appendChild(fragment);
  range.insertNode(wrapper);

  const nextRange = document.createRange();
  nextRange.selectNodeContents(wrapper);
  sel.removeAllRanges();
  sel.addRange(nextRange);
}

function unwrapElementPreservingChildren(el) {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) {
    parent.insertBefore(el.firstChild, el);
  }
  parent.removeChild(el);
}

function toggleSelectionSpanClass(editor, className) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
  const range = sel.getRangeAt(0);

  const anchorEl = range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
    ? range.commonAncestorContainer
    : range.commonAncestorContainer.parentElement;
  const existingWrap = anchorEl?.closest(`span.${className}`);
  if (existingWrap && editor.contains(existingWrap)) {
    const firstNode = existingWrap.firstChild;
    const lastNode = existingWrap.lastChild;
    unwrapElementPreservingChildren(existingWrap);
    if (firstNode && lastNode) {
      const nextRange = document.createRange();
      nextRange.setStartBefore(firstNode);
      nextRange.setEndAfter(lastNode);
      sel.removeAllRanges();
      sel.addRange(nextRange);
    }
    return;
  }

  const fragment = range.extractContents();
  fragment.querySelectorAll(`span.${className}`).forEach(unwrapElementPreservingChildren);
  const wrapper = document.createElement("span");
  wrapper.className = className;
  wrapper.appendChild(fragment);
  range.insertNode(wrapper);

  const nextRange = document.createRange();
  nextRange.selectNodeContents(wrapper);
  sel.removeAllRanges();
  sel.addRange(nextRange);
}

function clearRichTextSelectionFormatting(editor) {
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0) {
    const range = sel.getRangeAt(0);
    const commonEl = range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
      ? range.commonAncestorContainer
      : range.commonAncestorContainer.parentElement;
    const toUnwrap = Array.from(editor.querySelectorAll("span.rt-highlight, span.rt-text-lg")).filter((sp) => {
      if (commonEl && sp.contains(commonEl)) return true;
      return typeof range.intersectsNode === "function" && range.intersectsNode(sp);
    });
    toUnwrap.forEach(unwrapElementPreservingChildren);
  }
  document.execCommand("removeFormat", false, null);
}

function isBoldBaseEditor(editor) {
  if (!editor) return false;
  if (editor.dataset?.singleLine === "true") return true;
  const fw = parseInt(window.getComputedStyle(editor).fontWeight, 10);
  return !isNaN(fw) && fw >= 600;
}

function updateRichTextToolbarActiveStates(toolbar, editor) {
  if (!toolbar || !editor) return;
  const queryStateSafe = (cmd) => {
    try { return Boolean(document.queryCommandState(cmd)); } catch (e) { return false; }
  };
  const states = {
    bold: isBoldBaseEditor(editor) ? selectionHasInlineTag(editor, ["strong", "b"]) : queryStateSafe("bold"),
    italic: queryStateSafe("italic"),
    underline: queryStateSafe("underline"),
    strikeThrough: queryStateSafe("strikeThrough"),
    insertUnorderedList: queryStateSafe("insertUnorderedList"),
    highlight: selectionHasSpanClass(editor, "rt-highlight"),
    toggleSize: selectionHasSpanClass(editor, "rt-text-lg")
  };
  toolbar.querySelectorAll(".rt-tool-btn[data-rt-cmd]").forEach((btn) => {
    const cmd = btn.dataset.rtCmd;
    btn.classList.toggle("active", Boolean(states[cmd]));
  });
}

function positionAndShowRichTextToolbar() {
  const toolbar = document.getElementById("richTextFloatingToolbar");
  if (!toolbar) return;

  const sel = window.getSelection();
  const editor = getEligibleRichEditorForSelection(sel);
  if (!editor) {
    hideRichTextToolbar();
    return;
  }

  const range = sel.getRangeAt(0);
  let rect = range.getBoundingClientRect();
  if ((!rect || (rect.width === 0 && rect.height === 0)) && typeof range.getClientRects === "function") {
    rect = range.getClientRects()[0];
  }
  if (!rect || (rect.width === 0 && rect.height === 0)) {
    hideRichTextToolbar();
    return;
  }

  const isSingleLine = editor.dataset.singleLine === "true";
  const ulBtn = toolbar.querySelector('.rt-tool-btn[data-rt-cmd="insertUnorderedList"]');
  if (ulBtn) {
    ulBtn.style.display = isSingleLine ? "none" : "";
  }

  toolbar.style.visibility = "hidden";
  toolbar.style.display = "flex";
  const tw = toolbar.offsetWidth || 280;
  const th = toolbar.offsetHeight || 38;

  const margin = 8;
  const centerX = rect.left + rect.width / 2;
  const left = Math.max(margin, Math.min(window.innerWidth - tw - margin, centerX - tw / 2));

  const openDropdown = editor.closest(".dropdown-pill-wrapper")?.querySelector(".dropdown-menu.open");
  let top = rect.bottom + 8;
  const wouldOverflowBottom = top + th > window.innerHeight - margin;
  const preferAbove = Boolean(openDropdown) || wouldOverflowBottom;
  let flipped = false;
  if (preferAbove && rect.top - th - 8 >= margin) {
    top = rect.top - th - 8;
    flipped = true;
  } else if (wouldOverflowBottom) {
    top = Math.max(margin, rect.top - th - 8);
    flipped = true;
  }

  toolbar.style.left = `${Math.round(left)}px`;
  toolbar.style.top = `${Math.round(top)}px`;
  toolbar.classList.toggle("flipped-above", flipped);
  toolbar.style.visibility = "visible";

  activeRichTextEditor = editor;
  updateRichTextToolbarActiveStates(toolbar, editor);
}

function scheduleRichTextToolbarUpdate() {
  if (richToolbarRafId) cancelAnimationFrame(richToolbarRafId);
  richToolbarRafId = requestAnimationFrame(() => {
    richToolbarRafId = null;
    positionAndShowRichTextToolbar();
  });
}

function executeRichTextCommand(cmd, editor) {
  if (!editor || !cmd) return;
  editor.focus({ preventScroll: true });

  if (cmd === "toggleSize") {
    toggleSelectionSpanClass(editor, "rt-text-lg");
  } else if (cmd === "highlight") {
    toggleSelectionSpanClass(editor, "rt-highlight");
  } else if (cmd === "removeFormat") {
    clearRichTextSelectionFormatting(editor);
  } else if (cmd === "bold" && isBoldBaseEditor(editor)) {
    toggleSelectionInlineTag(editor, ["strong", "b"], "strong");
  } else {
    document.execCommand(cmd, false, null);
  }

  editor.dispatchEvent(new Event("input", { bubbles: true }));
  scheduleRichTextToolbarUpdate();
}

(function initRichTextAndSizeControls() {
  if (richTextControlsInitialized) return;
  richTextControlsInitialized = true;

  try {
    applyLargeTextPreference(localStorage.getItem(LARGE_TEXT_STORAGE_KEY) === "true");
  } catch (e) {}

  document.addEventListener("click", (e) => {
    const toggleBtn = e.target.closest?.("#textSizeToggleBtn");
    if (toggleBtn) {
      const next = !document.body.classList.contains("large-note-text");
      applyLargeTextPreference(next);
      return;
    }

    const toolBtn = e.target.closest?.("#richTextFloatingToolbar .rt-tool-btn");
    if (toolBtn) {
      const editor = activeRichTextEditor || getEligibleRichEditorForSelection(window.getSelection());
      if (editor) executeRichTextCommand(toolBtn.dataset.rtCmd, editor);
    }
  });

  document.addEventListener("mousedown", (e) => {
    if (e.target.closest?.("#richTextFloatingToolbar")) {
      e.preventDefault();
      return;
    }
    if (!e.target.closest?.('[data-rich-editor="true"]')) {
      hideRichTextToolbar();
    }
  });

  document.addEventListener("selectionchange", scheduleRichTextToolbarUpdate);
  document.addEventListener("mouseup", scheduleRichTextToolbarUpdate);
  document.addEventListener("keyup", scheduleRichTextToolbarUpdate);
  window.addEventListener("resize", () => {
    if (activeRichTextEditor) scheduleRichTextToolbarUpdate();
  });
  document.addEventListener("scroll", () => {
    if (activeRichTextEditor) scheduleRichTextToolbarUpdate();
  }, { capture: true, passive: true });

  document.addEventListener("keydown", (e) => {
    const editor = e.target.closest?.('[data-rich-editor="true"]');
    if (!editor) return;
    if (editor.dataset.singleLine === "true" && e.key === "Enter") {
      e.preventDefault();
      return;
    }
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === "b" || key === "i" || key === "u") {
      e.preventDefault();
      const cmdMap = { b: "bold", i: "italic", u: "underline" };
      executeRichTextCommand(cmdMap[key], editor);
    }
  });

  document.addEventListener("paste", (e) => {
    const editor = e.target.closest?.('[data-rich-editor="true"]');
    if (!editor) return;
    e.preventDefault();
    let text = e.clipboardData?.getData("text/plain") || "";
    if (editor.dataset.singleLine === "true") {
      text = text.replace(/\r?\n+/g, " ");
    }
    document.execCommand("insertText", false, text);
  });

  document.addEventListener("input", (e) => {
    const editor = e.target.closest?.('[data-rich-editor="true"]');
    if (!editor) return;
    if (editor.textContent === "" && editor.innerHTML === "<br>") {
      editor.innerHTML = "";
    }
  });
})();

let toastTimer = null;
function showStatus(text, options = {}) {
  const toast = document.getElementById("saveToast");
  if (!toast) return;
  if (toastTimer) clearTimeout(toastTimer);

  const opts = typeof options === "object" && options !== null ? options : {};
  toast.innerHTML = "";
  toast.classList.remove("has-action");

  const msgSpan = document.createElement("span");
  msgSpan.textContent = text;
  toast.appendChild(msgSpan);

  if (opts.actionLabel && typeof opts.onAction === "function") {
    toast.classList.add("has-action");
    const actBtn = document.createElement("button");
    actBtn.type = "button";
    actBtn.className = "toast-action-btn";
    actBtn.textContent = opts.actionLabel;
    actBtn.addEventListener("click", () => {
      toast.classList.remove("show", "has-action");
      opts.onAction();
    });
    toast.appendChild(actBtn);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "toast-dismiss-btn";
    closeBtn.setAttribute("aria-label", "Dismiss notification");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => {
      toast.classList.remove("show", "has-action");
    });
    toast.appendChild(closeBtn);
  }

  toast.classList.add("show");
  const duration = opts.duration || (opts.actionLabel ? 6500 : 2200);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show", "has-action");
  }, duration);
}

function getModifier(score) {
  return Math.floor((score - 10) / 2);
}

function getProfBonus(level) {
  return Math.ceil(1 + level / 4);
}

function formatSigned(val) {
  return val >= 0 ? `+${val}` : `${val}`;
}

function getSchoolCssClass(school) {
  if (!school) return "school-transmutation";
  const s = school.toLowerCase();
  if (s.includes("abjur")) return "school-abjuration";
  if (s.includes("conjur")) return "school-conjuration";
  if (s.includes("divin")) return "school-divination";
  if (s.includes("enchant")) return "school-enchantment";
  if (s.includes("evoc")) return "school-evocation";
  if (s.includes("illus")) return "school-illusion";
  if (s.includes("necro")) return "school-necromancy";
  if (s.includes("transmut")) return "school-transmutation";
  return "school-transmutation";
}

function getClassCssClass(className) {
  if (!className) return "class-fighter";
  const c = className.toLowerCase();
  if (c.includes("barbarian")) return "class-barbarian";
  if (c.includes("bard")) return "class-bard";
  if (c.includes("cleric")) return "class-cleric";
  if (c.includes("druid")) return "class-druid";
  if (c.includes("fighter")) return "class-fighter";
  if (c.includes("monk")) return "class-monk";
  if (c.includes("paladin")) return "class-paladin";
  if (c.includes("ranger")) return "class-ranger";
  if (c.includes("rogue")) return "class-rogue";
  if (c.includes("sorcerer")) return "class-sorcerer";
  if (c.includes("warlock")) return "class-warlock";
  if (c.includes("wizard")) return "class-wizard";
  if (c.includes("artificer")) return "class-artificer";
  return "class-fighter";
}

// Themes: Fantasy RPG Aesthetic Suite
const THEME_DEFINITIONS = {
  "theme-nexus": {
    name: "Arcane Codex",
    palette: "Gold & Obsidian",
    primary: "#d4af37",
    accent: "#201a2b",
    accentBorder: "rgba(212, 175, 55, 0.5)"
  },
  "theme-parchment": {
    name: "Ancient Parchment",
    palette: "Vellum & Iron Ink",
    primary: "#8b2500",
    accent: "#f4ebd9",
    accentBorder: "rgba(120, 80, 30, 0.5)"
  },
  "theme-amber": {
    name: "Dragon's Hoard",
    palette: "Ember Brass & Gold",
    primary: "#f59e0b",
    accent: "#fbbf24",
    accentBorder: ""
  },
  "theme-crimson": {
    name: "Blood War",
    palette: "Crimson & Dragon Scale",
    primary: "#f43f5e",
    accent: "#881337",
    accentBorder: ""
  },
  "theme-midnight": {
    name: "Astral Sea",
    palette: "Celestial Sapphire",
    primary: "#38bdf8",
    accent: "#00f0ff",
    accentBorder: ""
  },
  "theme-emerald": {
    name: "Feywild Glade",
    palette: "Verdant Moss & Jade",
    primary: "#10b981",
    accent: "#34d399",
    accentBorder: ""
  },
  "theme-violet": {
    name: "Netherese Void",
    palette: "Eldritch Amethyst",
    primary: "#a855f7",
    accent: "#c084fc",
    accentBorder: ""
  },
  "theme-monolith": {
    name: "Shadowfell Crypt",
    palette: "Obsidian & Iron",
    primary: "#f1f5f9",
    accent: "#475569",
    accentBorder: ""
  },
  "theme-cyberpunk": {
    name: "Wild Magic",
    palette: "Prismatic Aurora",
    primary: "#ec4899",
    accent: "#06b6d4",
    accentBorder: ""
  }
};

function isElVisible(el) {
  return Boolean(el && !el.classList.contains("is-hidden") && !el.hasAttribute("hidden") && getComputedStyle(el).display !== "none");
}

function updateCustomThemeUI(validTheme) {
  const def = THEME_DEFINITIONS[validTheme] || THEME_DEFINITIONS["theme-nexus"];
  const nameEl = document.getElementById("activeThemeName");
  if (nameEl) nameEl.textContent = def.name;

  const swatchEl = document.getElementById("activeThemeSwatch");
  if (swatchEl) {
    swatchEl.dataset.themeSwatch = validTheme;
    swatchEl.innerHTML = `
      <span class="theme-dot dot-primary"></span>
      <span class="theme-dot dot-accent"></span>
    `;
  }

  document.querySelectorAll(".theme-menu-item").forEach((item) => {
    const isActive = item.dataset.theme === validTheme;
    item.classList.toggle("active", isActive);
    item.setAttribute("aria-selected", isActive ? "true" : "false");
  });
}

function applyTheme(themeName) {
  const themes = Object.keys(THEME_DEFINITIONS);
  themes.forEach((t) => document.body.classList.remove(t));
  const validTheme = themes.includes(themeName) ? themeName : "theme-nexus";
  document.body.classList.add(validTheme);
  localStorage.setItem(THEME_STORAGE_KEY, validTheme);
  const sel = document.getElementById("themeSelect");
  if (sel && sel.value !== validTheme) sel.value = validTheme;
  updateCustomThemeUI(validTheme);
}

/* ==========================================================================
   CORE CALCULATIONS & HUD UPDATES
   ========================================================================== */

function updateXpBar() {
  const xpInput = document.getElementById("charExp");
  const fill = document.getElementById("xpBarFill");
  const nextLabel = document.getElementById("xpNextTierText");
  if (!xpInput || !fill) return;

  const raw = parseInt(String(xpInput.value).replace(/\D/g, ""), 10) || 0;
  const level = Math.min(20, Math.max(1, parseInt(document.getElementById("charLevel")?.value, 10) || 1));
  const xpThresholds = [
    0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000,
    85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000
  ];
  const curTier = xpThresholds[level - 1] || 0;
  const nextTier = xpThresholds[level] || 355000;
  const span = Math.max(1, nextTier - curTier);
  const progress = level >= 20 ? 100 : Math.min(100, Math.max(0, ((raw - curTier) / span) * 100));
  fill.style.width = `${progress}%`;
  if (nextLabel) {
    nextLabel.textContent = level >= 20 ? "/ MAX" : `/ ${nextTier.toLocaleString()}`;
  }
  const lvlUpBadge = document.getElementById("levelUpReadyBadge");
  if (lvlUpBadge) {
    const canLevelUp = level < 20 && raw >= nextTier;
    lvlUpBadge.hidden = !canLevelUp;
  }
}

function updateHealthBars(effects = null) {
  const curHp = parseInt(document.getElementById("curHp")?.value, 10) || 0;
  const baseMaxHp = Math.max(1, parseInt(document.getElementById("maxHp")?.value, 10) || 10);
  const activeEffects = effects || getActiveConditionEffects();
  const maxHp = getEffectiveMaxHp(activeEffects, baseMaxHp);
  const tempHp = Math.max(0, parseInt(document.getElementById("tempHp")?.value, 10) || 0);

  const hpPct = Math.min(100, Math.max(0, Math.round((Math.min(curHp, maxHp) / maxHp) * 100)));
  const tempPct = Math.min(100 - hpPct, Math.max(0, Math.round((tempHp / maxHp) * 100)));

  const hpFill = document.getElementById("heroHpBarFill");
  const tempFill = document.getElementById("heroTempHpBarFill");
  const caption = document.getElementById("hpStatusCaption");

  if (hpFill) hpFill.style.width = `${hpPct}%`;
  if (tempFill) tempFill.style.width = `${tempPct}%`;

  if (caption) {
    if (curHp <= 0) caption.textContent = "Unconscious / Dying (0%)";
    else if (hpPct <= 25) caption.textContent = `Critical (${hpPct}%)`;
    else if (hpPct <= 50) caption.textContent = `Bloodied (${hpPct}%)`;
    else caption.textContent = `HP (${hpPct}%)${tempHp > 0 ? ` +${tempHp} Temp` : ""}`;
  }

  const hpCard = document.querySelector(".hp-card");
  const hpStrip = document.getElementById("heroHealthStrip");
  const isCrit = curHp <= 0 || (hpPct <= 25 && curHp > 0);
  if (hpCard) {
    hpCard.classList.toggle("critical-hp", isCrit);
    hpCard.classList.toggle("max-hp-halved", maxHp < baseMaxHp);
  }
  if (hpStrip) hpStrip.classList.toggle("critical-hp", isCrit);
  if (typeof updateOwlbearVitalsHUD === "function") updateOwlbearVitalsHUD();
}

function updateConcentrationBanner() {
  const concInput = document.getElementById("spellConcentration");
  const banner = document.getElementById("globalConcentrationBanner");
  const nameEl = document.getElementById("globalConcentrationName");
  const spellVal = getPlainTextFieldValue(concInput);

  if (banner && nameEl) {
    if (spellVal) {
      banner.style.display = "inline-flex";
      nameEl.textContent = spellVal;
    } else {
      banner.style.display = "none";
      nameEl.textContent = "None";
    }
  }

  document.querySelectorAll(".spell-conc-btn").forEach((btn) => {
    const cardSpellName = btn.dataset.spellName || "";
    if (spellVal && cardSpellName.toLowerCase() === spellVal.toLowerCase()) {
      btn.classList.add("active");
      btn.textContent = "Concentrating";
    } else {
      btn.classList.remove("active");
      btn.textContent = "Concentrate";
    }
  });
}

/* ==========================================================================
   CONDITION & EXHAUSTION EFFECTS ENGINE
   Centralized rules maps drive the sheet UI, derived stats, and dice defaults.
   ========================================================================== */

const CONDITION_EFFECTS = {
  blinded: {
    label: "Blinded",
    attackRolls: "dis",
    notes: ["Attack rolls have Disadvantage", "Ability checks that rely on sight automatically fail"]
  },
  charmed: {
    label: "Charmed",
    notes: ["Can't attack the charmer", "The charmer has Advantage on social interaction checks"]
  },
  deafened: {
    label: "Deafened",
    notes: ["Can't hear", "Automatically fails ability checks that require hearing"]
  },
  frightened: {
    label: "Frightened",
    abilityChecks: "dis",
    attackRolls: "dis",
    notes: ["Ability checks and attack rolls have Disadvantage while the source of fear is in sight"]
  },
  grappled: {
    label: "Grappled",
    speed: "zero",
    notes: ["Speed is reduced to 0 ft", "Ends if the grappler is incapacitated or the grapple is broken"]
  },
  incapacitated: {
    label: "Incapacitated",
    notes: ["Can't take actions, Bonus Actions, or Reactions"]
  },
  invisible: {
    label: "Invisible",
    attackRolls: "adv",
    notes: ["Attack rolls have Advantage", "Attacks against you have Disadvantage"]
  },
  paralyzed: {
    label: "Paralyzed",
    speed: "zero",
    autoFailSaves: ["str", "dex"],
    notes: ["Speed is reduced to 0 ft", "Automatically fails Strength and Dexterity saves", "Incapacitated"]
  },
  petrified: {
    label: "Petrified",
    speed: "zero",
    autoFailSaves: ["str", "dex"],
    notes: ["Speed is reduced to 0 ft", "Automatically fails Strength and Dexterity saves", "Incapacitated"]
  },
  poisoned: {
    label: "Poisoned",
    abilityChecks: "dis",
    attackRolls: "dis",
    notes: ["Ability checks and attack rolls have Disadvantage"]
  },
  prone: {
    label: "Prone",
    attackRolls: "dis",
    notes: ["Attack rolls have Disadvantage", "Melee attacks against you have Advantage", "Ranged attacks against you have Disadvantage", "Standing up costs half your movement"]
  },
  restrained: {
    label: "Restrained",
    speed: "zero",
    attackRolls: "dis",
    saveDis: ["dex"],
    notes: ["Speed is reduced to 0 ft", "Attack rolls have Disadvantage", "Dexterity saving throws have Disadvantage"]
  },
  stunned: {
    label: "Stunned",
    speed: "zero",
    autoFailSaves: ["str", "dex"],
    notes: ["Speed is reduced to 0 ft", "Automatically fails Strength and Dexterity saves", "Incapacitated"]
  },
  unconscious: {
    label: "Unconscious",
    speed: "zero",
    autoFailSaves: ["str", "dex"],
    notes: ["Speed is reduced to 0 ft", "Automatically fails Strength and Dexterity saves", "Incapacitated and Prone"]
  }
};

const EXHAUSTION_EFFECTS = {
  1: { abilityChecks: "dis", note: "Disadvantage on ability checks" },
  2: { speed: "half", note: "Speed halved" },
  3: { attackRolls: "dis", savingThrows: "dis", note: "Disadvantage on attack rolls and saving throws" },
  4: { maxHp: "half", note: "Hit point maximum halved" },
  5: { speed: "zero", note: "Speed reduced to 0 ft" },
  6: { death: true, note: "Death" }
};

function combineRollModes(modes) {
  const list = (modes || []).filter(Boolean);
  if (!list.length) return null;
  if (list.includes("dis") && list.includes("adv")) return "norm";
  if (list.includes("dis")) return "dis";
  if (list.includes("adv")) return "adv";
  return null;
}

function getExhaustionLevel() {
  return Math.min(6, Math.max(0, parseInt(document.getElementById("exhaustionLevel")?.value, 10) || 0));
}

function getActiveConditionEffects() {
  const abilityCheckModes = [];
  const attackRollModes = [];
  const savingThrowModes = [];
  const saveDisAbilities = new Set();
  const autoFailSaves = new Set();
  const notes = [];
  let speed = null;
  let maxHp = null;
  let death = false;

  const mergeEffect = (effect, sourceLabel) => {
    if (!effect) return;
    if (effect.abilityChecks) abilityCheckModes.push(effect.abilityChecks);
    if (effect.attackRolls) attackRollModes.push(effect.attackRolls);
    if (effect.savingThrows === "dis" || effect.savingThrows === "adv") {
      savingThrowModes.push(effect.savingThrows);
    }
    (effect.saveDis || []).forEach((attr) => saveDisAbilities.add(attr));
    (effect.autoFailSaves || []).forEach((attr) => autoFailSaves.add(attr));
    if (effect.speed === "zero") speed = "zero";
    else if (effect.speed === "half" && speed !== "zero") speed = "half";
    if (effect.maxHp === "half") maxHp = "half";
    if (effect.death) death = true;
    if (effect.note) notes.push(`${sourceLabel}: ${effect.note}`);
    (effect.notes || []).forEach((note) => notes.push(`${sourceLabel}: ${note}`));
  };

  myActiveConditions.forEach((conditionKey) => {
    const effect = CONDITION_EFFECTS[conditionKey];
    if (!effect) return;
    mergeEffect(effect, effect.label);
  });

  const exhaustionLevel = getExhaustionLevel();
  for (let level = 1; level <= exhaustionLevel; level += 1) {
    const effect = EXHAUSTION_EFFECTS[level];
    if (effect) mergeEffect(effect, `Exhaustion ${level}`);
  }

  return {
    abilityChecks: combineRollModes(abilityCheckModes),
    attackRolls: combineRollModes(attackRollModes),
    savingThrows: combineRollModes(savingThrowModes),
    saveDisAbilities,
    autoFailSaves,
    speed,
    maxHp,
    death,
    notes,
    exhaustionLevel
  };
}

function getBaseSpeedValue() {
  return Math.max(0, parseInt(document.getElementById("charSpeed")?.value, 10) || 0);
}

function getEffectiveSpeed(effects, baseSpeed = null) {
  const base = baseSpeed === null ? getBaseSpeedValue() : baseSpeed;
  if (effects.speed === "zero") return 0;
  let spd = effects.speed === "half" ? Math.floor(base / 2) : base;
  if (isCharacterOverencumbered) spd = Math.max(0, spd - 10);
  return spd;
}

function getEffectiveMaxHp(effects, baseMaxHp = null) {
  const base = baseMaxHp === null
    ? Math.max(1, parseInt(document.getElementById("maxHp")?.value, 10) || 10)
    : baseMaxHp;
  return effects.maxHp === "half" ? Math.max(1, Math.floor(base / 2)) : base;
}

function updateDiceModeUI() {
  document.querySelectorAll(".dice-mode-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === currentDiceMode);
  });

  const group = document.querySelector(".dice-mode-group");
  if (group) {
    const isConditionImposed = Boolean(conditionImposedDiceMode);
    group.classList.toggle("condition-imposed", isConditionImposed);
    group.classList.toggle("condition-imposed-adv", conditionImposedDiceMode === "adv");
    group.title = isConditionImposed
      ? `Condition default: ${conditionImposedDiceMode === "adv" ? "Advantage" : "Disadvantage"}. Choose a mode manually to override.`
      : "Toggle Advantage or Disadvantage";
  }
}

function setManualDiceMode(mode) {
  manualDiceMode = mode === "adv" || mode === "dis" ? mode : "norm";
  conditionImposedDiceMode = null;
  currentDiceMode = manualDiceMode;
  updateDiceModeUI();
}

function getConditionRollModeForCategory(category, attr = null, effects = null) {
  const activeEffects = effects || getActiveConditionEffects();

  if (category === "save") {
    if (attr && activeEffects.autoFailSaves.has(attr)) return "autoFail";

    const saveModes = [];
    if (activeEffects.savingThrows === "dis" || activeEffects.savingThrows === "adv") {
      saveModes.push(activeEffects.savingThrows);
    }
    if (attr && activeEffects.saveDisAbilities.has(attr)) saveModes.push("dis");
    return combineRollModes(saveModes);
  }

  if (category === "attack") return activeEffects.attackRolls;
  return activeEffects.abilityChecks;
}

function applyConditionRollMode(category, attr = null) {
  lastRollCategory = category;
  lastRollAttr = attr;

  const mode = getConditionRollModeForCategory(category, attr);

  if (mode === "autoFail") {
    conditionImposedDiceMode = null;
    currentDiceMode = manualDiceMode;
    updateDiceModeUI();
    return "autoFail";
  }

  if (mode && manualDiceMode === "norm") {
    conditionImposedDiceMode = mode === "norm" ? null : mode;
    currentDiceMode = mode;
  } else {
    conditionImposedDiceMode = null;
    currentDiceMode = manualDiceMode;
  }

  updateDiceModeUI();
  return mode;
}

function refreshConditionDiceMode() {
  if (!lastRollCategory) return;
  applyConditionRollMode(lastRollCategory, lastRollAttr);
}

function setConditionRollFlag(element, mode, insertBefore = null) {
  if (!element) return;

  const existingFlag = element.querySelector(".cond-roll-flag");
  element.classList.toggle("condition-roll-warning", mode === "dis");
  element.classList.toggle("condition-roll-positive", mode === "adv");

  if (mode !== "dis" && mode !== "adv") {
    delete element.dataset.rollMode;
    if (existingFlag) existingFlag.remove();
    return;
  }

  element.dataset.rollMode = mode;
  let flag = existingFlag;
  if (!flag) {
    flag = document.createElement("span");
    flag.className = "cond-roll-flag";
    if (insertBefore && insertBefore.parentNode === element) {
      element.insertBefore(flag, insertBefore);
    } else {
      element.appendChild(flag);
    }
  }

  flag.classList.toggle("adv", mode === "adv");
  flag.textContent = mode === "adv" ? "ADV" : "DIS";
  flag.title = mode === "adv"
    ? "Condition default: Advantage on this roll"
    : "Condition default: Disadvantage on this roll";
}

function applyConditionIndicators(effects) {
  const checkMode = effects.abilityChecks;
  document.querySelectorAll(".attr-mod-box.roll-btn").forEach((box) => {
    setConditionRollFlag(box, checkMode);
  });

  document.querySelectorAll(".skill-row").forEach((row) => {
    setConditionRollFlag(row, checkMode, row.querySelector(".hex-die"));
  });

  const initiativeOrb = document.getElementById("rollInitiativeOrb");
  if (initiativeOrb) {
    initiativeOrb.classList.toggle("condition-roll-warning", checkMode === "dis");
    initiativeOrb.classList.toggle("condition-roll-positive", checkMode === "adv");
    const baseTitle = initiativeOrb.dataset.baseConditionTitle || initiativeOrb.getAttribute("title") || "Click to Roll Initiative!";
    initiativeOrb.dataset.baseConditionTitle = baseTitle;
    initiativeOrb.title = checkMode === "dis"
      ? `${baseTitle} — Disadvantage (condition)`
      : checkMode === "adv"
        ? `${baseTitle} — Advantage (condition)`
        : baseTitle;
  }

  ["str", "dex", "con", "int", "wis", "cha"].forEach((stat) => {
    const saveBox = document.querySelector(`.attr-pod[data-attr="${stat}"] .attr-save-box`);
    if (!saveBox) return;

    const autoFail = effects.autoFailSaves.has(stat);
    const saveModes = [];
    if (effects.savingThrows === "dis" || effects.savingThrows === "adv") {
      saveModes.push(effects.savingThrows);
    }
    if (effects.saveDisAbilities.has(stat)) saveModes.push("dis");
    const mode = combineRollModes(saveModes);

    saveBox.classList.toggle("condition-save-warning", !autoFail && mode === "dis");
    saveBox.classList.toggle("condition-save-critical", autoFail);

    let flag = saveBox.querySelector(".save-cond-flag");
    if (autoFail || mode === "dis" || mode === "adv") {
      if (!flag) {
        flag = document.createElement("span");
        flag.className = "cond-roll-flag save-cond-flag";
        const die = saveBox.querySelector(".hex-die");
        if (die) saveBox.insertBefore(flag, die);
        else saveBox.appendChild(flag);
      }
      flag.classList.toggle("critical", autoFail);
      flag.classList.toggle("adv", !autoFail && mode === "adv");
      flag.textContent = autoFail ? "FAIL" : (mode === "adv" ? "ADV" : "DIS");
      flag.title = autoFail
        ? "Automatically fails this saving throw due to an active condition"
        : mode === "adv"
          ? "Condition default: Advantage on this saving throw"
          : "Condition default: Disadvantage on this saving throw";
    } else if (flag) {
      flag.remove();
    }
  });

  const saveNotice = document.getElementById("savingThrowConditionNotice");
  if (saveNotice) {
    const autoFailLabels = [...effects.autoFailSaves].map((stat) => stat.toUpperCase());
    const parts = [];
    if (autoFailLabels.length) parts.push(`${autoFailLabels.join(" & ")} saves AUTO-FAIL`);
    if (effects.savingThrows === "dis") parts.push("Saving Throws: DIS");
    else if (effects.savingThrows === "adv") parts.push("Saving Throws: ADV");
    else {
      const saveDisLabels = [...effects.saveDisAbilities]
        .filter((stat) => !effects.autoFailSaves.has(stat))
        .map((stat) => stat.toUpperCase());
      if (saveDisLabels.length) parts.push(`${saveDisLabels.join(" & ")} Saves: DIS`);
    }

    saveNotice.hidden = parts.length === 0;
    saveNotice.textContent = parts.join(" • ");
    saveNotice.classList.toggle("critical", autoFailLabels.length > 0);
    saveNotice.classList.toggle("positive", autoFailLabels.length === 0 && effects.savingThrows === "adv");
  }

  const attackMode = effects.attackRolls;
  document.querySelectorAll(".wpn-roll-atk-btn").forEach((btn) => {
    btn.classList.toggle("condition-roll-warning", attackMode === "dis");
    btn.classList.toggle("condition-roll-positive", attackMode === "adv");
    btn.dataset.rollMode = attackMode || "";
    const baseTitle = btn.dataset.baseConditionTitle || btn.getAttribute("title") || "Roll Weapon Attack";
    btn.dataset.baseConditionTitle = baseTitle;
    btn.title = attackMode === "dis"
      ? `${baseTitle} — Disadvantage (condition)`
      : attackMode === "adv"
        ? `${baseTitle} — Advantage (condition)`
        : baseTitle;
  });

  const spellAttackBtn = document.getElementById("rollSpellAttackBtn");
  if (spellAttackBtn) {
    spellAttackBtn.classList.toggle("condition-roll-warning", attackMode === "dis");
    spellAttackBtn.classList.toggle("condition-roll-positive", attackMode === "adv");
    const spellCard = spellAttackBtn.closest(".spell-stat-card");
    if (spellCard) {
      spellCard.classList.toggle("condition-roll-warning", attackMode === "dis");
      spellCard.classList.toggle("condition-roll-positive", attackMode === "adv");
      setConditionRollFlag(spellCard, attackMode);
    }
  }

  const deathSaveBtn = document.getElementById("rollDeathSaveBtn");
  if (deathSaveBtn) {
    const deathSaveMode = effects.savingThrows;
    deathSaveBtn.classList.toggle("condition-roll-warning", deathSaveMode === "dis");
    deathSaveBtn.classList.toggle("condition-roll-positive", deathSaveMode === "adv");
    const deathTop = deathSaveBtn.closest(".death-card")?.querySelector(".vitals-card-top");
    if (deathTop) {
      let flag = deathTop.querySelector(".cond-roll-flag");
      if (deathSaveMode === "dis" || deathSaveMode === "adv") {
        if (!flag) {
          flag = document.createElement("span");
          flag.className = "cond-roll-flag";
          deathTop.insertBefore(flag, deathSaveBtn);
        }
        flag.classList.toggle("adv", deathSaveMode === "adv");
        flag.textContent = deathSaveMode === "adv" ? "ADV" : "DIS";
      } else if (flag) {
        flag.remove();
      }
    }
  }
}

function applyDerivedConditionDisplays(effects) {
  const baseSpeed = getBaseSpeedValue();
  const effectiveSpeed = getEffectiveSpeed(effects, baseSpeed);
  const speedAffected = effectiveSpeed !== baseSpeed;

  const speedBaseWrap = document.getElementById("speedBaseWrap");
  const speedDerived = document.getElementById("speedDerivedDisplay");
  const speedOrb = document.getElementById("speedOrb");

  if (speedBaseWrap) speedBaseWrap.classList.toggle("is-overridden", speedAffected);
  if (speedOrb) speedOrb.classList.toggle("speed-affected", speedAffected);
  if (speedDerived) {
    speedDerived.hidden = !speedAffected;
    speedDerived.textContent = speedAffected ? `${effectiveSpeed} ft` : "";
  }
  if (speedOrb) {
    const reasons = [];
    if (effects.speed) reasons.push("active conditions");
    if (isCharacterOverencumbered) reasons.push("overencumbered (-10 ft)");
    speedOrb.title = speedAffected
      ? `Base speed ${baseSpeed} ft — reduced to ${effectiveSpeed} ft (${reasons.join(", ") || "modified"})`
      : `Base speed ${baseSpeed} ft`;
  }

  const baseMaxHp = Math.max(1, parseInt(document.getElementById("maxHp")?.value, 10) || 10);
  const effectiveMaxHp = getEffectiveMaxHp(effects, baseMaxHp);
  const maxHpAffected = effectiveMaxHp !== baseMaxHp;

  const maxHpWrap = document.getElementById("maxHpBaseWrap");
  const maxHpDerived = document.getElementById("maxHpDerivedDisplay");
  const hpGauge = document.getElementById("hpGaugeBox");

  if (maxHpWrap) maxHpWrap.classList.toggle("is-overridden", maxHpAffected);
  if (hpGauge) hpGauge.classList.toggle("max-hp-affected", maxHpAffected);
  if (maxHpDerived) {
    maxHpDerived.hidden = !maxHpAffected;
    maxHpDerived.textContent = maxHpAffected ? `= ${effectiveMaxHp}` : "";
  }
  const maxHpInput = document.getElementById("maxHp");
  if (maxHpInput) {
    const baseTitle = maxHpInput.dataset.baseConditionTitle || "Max HP";
    maxHpInput.dataset.baseConditionTitle = baseTitle;
    maxHpInput.title = maxHpAffected
      ? `${baseTitle} — effective maximum is ${effectiveMaxHp} (condition)`
      : baseTitle;
  }
}

function renderConditionEffectsSummary(effects) {
  const wrapper = document.getElementById("conditionEffectsSummary");
  const tags = document.getElementById("conditionEffectsTags");
  if (!wrapper || !tags) return;

  const items = [];
  const addTag = (text, tone = "neutral") => items.push({ text, tone });

  if (effects.abilityChecks === "dis") addTag("Checks: DIS", "warning");
  else if (effects.abilityChecks === "adv") addTag("Checks: ADV", "positive");
  else if (effects.abilityChecks === "norm") addTag("Checks: ADV + DIS cancel", "neutral");

  if (effects.attackRolls === "dis") addTag("Attacks: DIS", "warning");
  else if (effects.attackRolls === "adv") addTag("Attacks: ADV", "positive");
  else if (effects.attackRolls === "norm") addTag("Attacks: ADV + DIS cancel", "neutral");

  if (effects.savingThrows === "dis") addTag("Saves: DIS", "warning");
  else if (effects.savingThrows === "adv") addTag("Saves: ADV", "positive");
  else if (effects.savingThrows === "norm") addTag("Saves: ADV + DIS cancel", "neutral");

  if (effects.saveDisAbilities.size && effects.savingThrows !== "dis") {
    const saveDisLabels = [...effects.saveDisAbilities]
      .filter((stat) => !effects.autoFailSaves.has(stat))
      .map((stat) => stat.toUpperCase());
    if (saveDisLabels.length) addTag(`${saveDisLabels.join(" & ")} Saves: DIS`, "warning");
  }

  if (effects.autoFailSaves.size) {
    addTag(`${[...effects.autoFailSaves].map((s) => s.toUpperCase()).join(" & ")} Saves: AUTO-FAIL`, "critical");
  }

  if (effects.speed) {
    const effectiveSpeed = getEffectiveSpeed(effects);
    addTag(`Speed: ${effectiveSpeed} ft${effects.speed === "half" ? " (half)" : ""}`, "warning");
  }

  if (effects.maxHp === "half") {
    addTag(`Max HP: ${getEffectiveMaxHp(effects)} (half)`, "warning");
  }

  if (effects.death) addTag("Exhaustion 6: DEATH", "critical");

  wrapper.hidden = items.length === 0;
  wrapper.title = effects.notes.join("\n");
  tags.innerHTML = items.map((item) => (
    `<span class="cond-effect-tag ${item.tone}">${escapeHtml(item.text)}</span>`
  )).join("");
}

function hasIncapacitatingCondition() {
  return myActiveConditions.some((c) => INCAPACITATING_CONDITIONS.has(c));
}

function updateActionEconomyLockState() {
  const strip = document.querySelector(".action-economy-strip");
  if (!strip) return;
  const locked = hasIncapacitatingCondition();
  strip.classList.toggle("econ-locked", locked);
  ["econ_action", "econ_bonus", "econ_reaction"].forEach((id) => {
    const cb = document.getElementById(id);
    if (!cb) return;
    cb.disabled = locked;
    const chip = cb.closest(".econ-chip");
    if (chip) {
      chip.title = locked ? "Incapacitated: cannot take actions, bonus actions, or reactions" : "";
    }
  });
  let badge = strip.querySelector(".econ-locked-badge");
  if (locked) {
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "econ-locked-badge";
      badge.textContent = "Incapacitated";
      strip.appendChild(badge);
    }
  } else if (badge) {
    badge.remove();
  }
}

function syncHitDiceToLevel(level) {
  if (isApplyingLoadedCharacter) return;
  const hdMaxEl = document.getElementById("hitDiceMax");
  const hdCurEl = document.getElementById("hitDiceCur");
  if (!hdMaxEl) {
    lastSyncedHitDiceLevel = level;
    return;
  }
  const prevMax = parseInt(hdMaxEl.value, 10) || 1;
  const prevCur = parseInt(hdCurEl?.value, 10) || 0;
  if (level !== lastSyncedHitDiceLevel && (prevMax === lastSyncedHitDiceLevel || prevMax === 1)) {
    const delta = level - lastSyncedHitDiceLevel;
    hdMaxEl.value = level;
    if (hdCurEl) {
      const nextCur = delta > 0 ? Math.min(level, prevCur + delta) : Math.min(level, prevCur);
      hdCurEl.value = Math.max(0, nextCur);
    }
  }
  lastSyncedHitDiceLevel = level;
}

function refreshConditionEffects() {
  const exhaustionInput = document.getElementById("exhaustionLevel");
  if (exhaustionInput && exhaustionInput.value !== "") {
    const clamped = Math.min(6, Math.max(0, parseInt(exhaustionInput.value, 10) || 0));
    if (String(clamped) !== String(exhaustionInput.value)) exhaustionInput.value = clamped;
  }

  const effects = getActiveConditionEffects();
  applyConditionIndicators(effects);
  applyDerivedConditionDisplays(effects);
  renderConditionEffectsSummary(effects);
  refreshConditionDiceMode();
  updateActionEconomyLockState();
  updateHealthBars(effects);

  const conditionsContainer = document.querySelector(".conditions-container");
  if (conditionsContainer) {
    const hasWarningEffect = Boolean(
      effects.abilityChecks === "dis" ||
      effects.attackRolls === "dis" ||
      effects.savingThrows === "dis" ||
      effects.saveDisAbilities.size ||
      effects.autoFailSaves.size ||
      effects.speed ||
      effects.maxHp ||
      effects.death
    );
    const hasPositiveEffect = Boolean(
      effects.abilityChecks === "adv" ||
      effects.attackRolls === "adv" ||
      effects.savingThrows === "adv"
    );

    conditionsContainer.classList.toggle("has-condition-effects", hasWarningEffect || hasPositiveEffect);
    conditionsContainer.classList.toggle("condition-positive", hasPositiveEffect && !hasWarningEffect);
    conditionsContainer.classList.toggle("condition-death", effects.death);
  }

  return effects;
}

const COIN_CP_VALUES = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };

function updateAttunementCounter() {
  const pill = document.getElementById("attunementCountPill");
  let activeCount = 0;
  const attunedNames = [];
  for (let i = 1; i <= 3; i++) {
    const cb = document.getElementById(`attune_cb_${i}`);
    const nm = getPlainTextFieldValue(document.getElementById(`attune_item_${i}`));
    if (cb?.checked) {
      activeCount += 1;
      if (nm) attunedNames.push(nm.toLowerCase());
    }
  }
  if (pill) {
    pill.textContent = `${activeCount} / 3 Attuned`;
    pill.style.borderColor = activeCount >= 3 ? "var(--accent-gold)" : "";
  }
  return { activeCount, attunedNames };
}

function adjustCoinPurse(mode, amount, denom) {
  const amt = Math.max(0, Math.floor(parseFloat(amount) || 0));
  if (!amt || !COIN_CP_VALUES[denom]) return;

  const coins = {};
  ["cp", "sp", "ep", "gp", "pp"].forEach((d) => {
    coins[d] = Math.max(0, parseInt(document.getElementById(`coin_${d}`)?.value, 10) || 0);
  });

  if (mode === "add") {
    coins[denom] += amt;
    const el = document.getElementById(`coin_${denom}`);
    if (el) el.value = coins[denom];
    updateWealthAndEncumbrance();
    saveSheet(false);
    showStatus(`Added ${amt} ${denom.toUpperCase()}`);
    return;
  }

  const costCp = amt * COIN_CP_VALUES[denom];
  const totalCp = (coins.cp * 1) + (coins.sp * 10) + (coins.ep * 50) + (coins.gp * 100) + (coins.pp * 1000);
  if (totalCp < costCp) {
    showStatus(`Not enough coin wealth (need ${(costCp / 100).toFixed(2)} GP, have ${(totalCp / 100).toFixed(2)} GP).`, 3600);
    return;
  }

  if (coins[denom] >= amt) {
    coins[denom] -= amt;
  } else {
    // Pay what is available in target coin, then break higher/other coins for exact change
    let rem = totalCp - costCp;
    coins.pp = coins.pp; // try keeping untouched unless needed
    const ppKeep = Math.min(coins.pp, Math.floor(rem / 1000));
    coins.pp = ppKeep;
    rem -= ppKeep * 1000;
    const epKeep = Math.min(coins.ep, Math.floor(rem / 50));
    coins.ep = epKeep;
    rem -= epKeep * 50;
    coins.gp = Math.floor(rem / 100);
    rem %= 100;
    coins.sp = Math.floor(rem / 10);
    coins.cp = rem % 10;
  }

  ["cp", "sp", "ep", "gp", "pp"].forEach((d) => {
    const el = document.getElementById(`coin_${d}`);
    if (el) el.value = coins[d];
  });
  updateWealthAndEncumbrance();
  saveSheet(false);
  showStatus(`Spent ${amt} ${denom.toUpperCase()} (change updated)`);
}

function consolidateCoinPurse() {
  const coins = {};
  ["cp", "sp", "ep", "gp", "pp"].forEach((d) => {
    coins[d] = Math.max(0, parseInt(document.getElementById(`coin_${d}`)?.value, 10) || 0);
  });
  let totalCp = (coins.cp * 1) + (coins.sp * 10) + (coins.ep * 50) + (coins.gp * 100) + (coins.pp * 1000);
  coins.pp = Math.floor(totalCp / 1000);
  totalCp %= 1000;
  coins.gp = Math.floor(totalCp / 100);
  totalCp %= 100;
  coins.ep = 0;
  coins.sp = Math.floor(totalCp / 10);
  coins.cp = totalCp % 10;
  ["cp", "sp", "ep", "gp", "pp"].forEach((d) => {
    const el = document.getElementById(`coin_${d}`);
    if (el) el.value = coins[d];
  });
  updateWealthAndEncumbrance();
  saveSheet(false);
  showStatus("Coins consolidated to highest denominations!");
}

function updateWealthAndEncumbrance() {
  const cp = parseInt(document.getElementById("coin_cp")?.value, 10) || 0;
  const sp = parseInt(document.getElementById("coin_sp")?.value, 10) || 0;
  const ep = parseInt(document.getElementById("coin_ep")?.value, 10) || 0;
  const gp = parseInt(document.getElementById("coin_gp")?.value, 10) || 0;
  const pp = parseInt(document.getElementById("coin_pp")?.value, 10) || 0;

  const totalGp = gp + (pp * 10) + (ep * 0.5) + (sp * 0.1) + (cp * 0.01);
  const wealthEl = document.getElementById("totalWealthGpDisplay");
  if (wealthEl) {
    wealthEl.textContent = `Total Value: ${totalGp.toLocaleString(undefined, { maximumFractionDigits: 2 })} GP`;
  }

  const totalCoins = Math.max(0, cp) + Math.max(0, sp) + Math.max(0, ep) + Math.max(0, gp) + Math.max(0, pp);
  const coinLbs = totalCoins / 50;

  const strScore = parseInt(document.getElementById("attr_str")?.value, 10) || 10;
  const maxCarry = strScore * 15;

  let itemsLbs = 0;
  if (Array.isArray(myStructuredInventory)) {
    myStructuredInventory.forEach((item) => {
      if (item.ignoreWeight) return;
      const q = parseFloat(item.qty) || 0;
      const w = parseFloat(item.weight) || 0;
      itemsLbs += q * w;
    });
  }
  const carriedLbs = itemsLbs + coinLbs;
  isCharacterOverencumbered = carriedLbs > maxCarry;

  const weightDisplay = document.getElementById("carryWeightDisplay");
  const barFill = document.getElementById("encumbranceBarFill");
  const statusText = document.getElementById("encumbranceStatusText");
  const coinNote = document.getElementById("coinWeightNote");
  const warnBadge = document.getElementById("encumbranceWarnBadge");

  if (weightDisplay) {
    weightDisplay.textContent = `${carriedLbs.toFixed(1).replace(/\.0$/, "")} / ${maxCarry} lbs`;
  }
  if (coinNote) {
    coinNote.textContent = `Includes ${coinLbs.toFixed(1).replace(/\.0$/, "")} lbs from ${totalCoins} coins (50 coins = 1 lb)`;
  }
  if (warnBadge) {
    warnBadge.hidden = !isCharacterOverencumbered;
  }

  const pct = Math.min(100, Math.max(0, (carriedLbs / Math.max(1, maxCarry)) * 100));
  if (barFill) {
    barFill.style.width = `${pct}%`;
    barFill.style.background = isCharacterOverencumbered ? "#ef4444" : (pct > 66 ? "#f59e0b" : "#10b981");
  }
  if (statusText) {
    if (isCharacterOverencumbered) {
      statusText.textContent = `Overencumbered! Speed -10 ft (Max = ${maxCarry} lbs)`;
    } else {
      statusText.textContent = `Unencumbered (Max = STR × 15 = ${maxCarry} lbs)`;
    }
  }

  if (typeof applyDerivedConditionDisplays === "function" && typeof getActiveConditionEffects === "function") {
    applyDerivedConditionDisplays(getActiveConditionEffects());
  }
}

function updateTabCounters() {
  const traitsBadge = document.getElementById("traitsCountBadge");
  const spellsBadge = document.getElementById("spellsCountBadge");
  if (traitsBadge) traitsBadge.textContent = myCharacterTraits.length;
  if (spellsBadge) spellsBadge.textContent = myCharacterSpells.length;
}

function filterSkillsMatrix() {
  const q = (document.getElementById("quickSkillSearch")?.value || "").toLowerCase().trim();

  document.querySelectorAll(".skill-attr-column").forEach((col) => {
    let visibleCount = 0;
    col.querySelectorAll(".skill-row").forEach((row) => {
      const label = (row.querySelector(".skill-label")?.textContent || "").toLowerCase();
      const isProf = !!row.querySelector(".prof-cb")?.checked;
      const isExp = !!row.querySelector(".exp-cb")?.checked;

      const matchesSearch = !q || label.includes(q);
      const matchesProf = !filterProficientSkillsOnly || isProf || isExp;

      if (matchesSearch && matchesProf) {
        row.style.display = "flex";
        visibleCount++;
      } else {
        row.style.display = "none";
      }
    });
    col.style.display = visibleCount > 0 ? "flex" : "none";
  });
}

function getSpellcastingAbilityInfo() {
  const abilRaw = getPlainTextFieldValue(document.getElementById("spellAbility")).toLowerCase() || "int";
  const statKey = ["str", "dex", "con", "int", "wis", "cha"].find((k) => abilRaw.includes(k)) || "int";
  const score = parseInt(document.getElementById(`attr_${statKey}`)?.value, 10) || 10;
  const mod = getModifier(score);
  return { statKey, mod };
}

function syncSpellStatsFromAbility(quiet = true) {
  const { statKey, mod } = getSpellcastingAbilityInfo();
  const level = Math.min(20, Math.max(1, parseInt(document.getElementById("charLevel")?.value, 10) || 1));
  const prof = getProfBonus(level);
  const dcEl = document.getElementById("spellDc");
  const atkEl = document.getElementById("spellAtkBonus");
  const abilEl = document.getElementById("spellAbility");
  if (!quiet && abilEl && !getPlainTextFieldValue(abilEl)) {
    setFieldInputValue(abilEl, statKey.toUpperCase());
  }
  if (dcEl) dcEl.value = 8 + prof + mod;
  if (atkEl) atkEl.value = formatSigned(prof + mod);
  if (!quiet) {
    saveSheet(false);
    showStatus(`Synced Spell Stats from ${statKey.toUpperCase()}!`);
  }
}

function computeSmartWeaponStats(wpn, mods, prof, spellMod) {
  const abil = wpn?.ability || "manual";
  if (abil === "manual") return null;
  let abilMod = mods.str || 0;
  if (abil === "dex") abilMod = mods.dex || 0;
  else if (abil === "finesse") abilMod = Math.max(mods.str || 0, mods.dex || 0);
  else if (abil === "spell") abilMod = spellMod || 0;

  const isProf = wpn.prof !== false;
  const magic = parseInt(wpn.magic, 10) || 0;
  const atkTotal = abilMod + (isProf ? prof : 0) + magic;
  const dmgMod = abilMod + magic;

  let nextDmg = stripRichHtmlToPlainText(wpn.dmg || "");
  const diceHeadMatch = nextDmg.match(/^\s*(\d*d\d+(?:\s*\+\s*\d*d\d+)*)/i);
  if (diceHeadMatch) {
    const dicePart = diceHeadMatch[1].replace(/\s+/g, "");
    nextDmg = `${dicePart}${dmgMod !== 0 ? (dmgMod > 0 ? `+${dmgMod}` : `${dmgMod}`) : ""}`;
  }
  return {
    atk: formatSigned(atkTotal),
    dmg: nextDmg
  };
}

function syncSmartWeaponsInPlace(mods, prof, spellMod) {
  if (!Array.isArray(myCharacterWeapons)) return;
  const entries = document.querySelectorAll("#weaponsContainer .attack-entry");
  myCharacterWeapons.forEach((wpn, idx) => {
    const computed = computeSmartWeaponStats(wpn, mods, prof, spellMod);
    if (!computed) return;
    wpn.atk = computed.atk;
    if (computed.dmg) wpn.dmg = computed.dmg;
    const row = entries[idx];
    if (row) {
      const atkEl = row.querySelector(".wpn-atk-input");
      if (atkEl && document.activeElement !== atkEl) atkEl.value = wpn.atk;
      const dmgEl = row.querySelector(".wpn-dmg-input");
      if (dmgEl && computed.dmg && document.activeElement !== dmgEl) {
        setFieldInputValue(dmgEl, wpn.dmg);
      }
    }
  });
}

function recalculateAll() {
  const levelInput = document.getElementById("charLevel");
  const level = Math.min(20, Math.max(1, parseInt(levelInput?.value, 10) || 1));
  syncHitDiceToLevel(level);
  const prof = getProfBonus(level);
  const isJackOfAllTrades = !!document.getElementById("jackOfAllTradesCb")?.checked;
  const halfProf = Math.floor(prof / 2);

  const profBonusDisplay = document.getElementById("profBonusDisplay");
  if (profBonusDisplay) profBonusDisplay.textContent = formatSigned(prof);

  const stats = ["str", "dex", "con", "int", "wis", "cha"];
  const mods = {};

  stats.forEach((stat) => {
    const rawScore = parseInt(document.getElementById(`attr_${stat}`)?.value, 10);
    const scoreVal = Number.isNaN(rawScore) ? 10 : rawScore;
    const mod = getModifier(scoreVal);
    mods[stat] = mod;

    const modElem = document.getElementById(`mod_${stat}`);
    if (modElem) modElem.textContent = formatSigned(mod);

    const isSaveChecked = document.getElementById(`save_${stat}`)?.checked;
    const saveValElem = document.getElementById(`save_val_${stat}`);
    if (saveValElem) {
      const saveTotal = isSaveChecked ? mod + prof : mod;
      saveValElem.textContent = formatSigned(saveTotal);
    }
  });

  // Initiative Orb Calculation
  const initMisc = parseInt(document.getElementById("initBonusMod")?.value, 10) || 0;
  const initTotal = (mods["dex"] || 0) + initMisc + (isJackOfAllTrades ? halfProf : 0);
  const initDisplay = document.getElementById("initiativeDisplay");
  if (initDisplay) initDisplay.textContent = formatSigned(initTotal);

  let percBonus = mods["wis"] || 0;
  let insBonus = mods["wis"] || 0;
  let invBonus = mods["int"] || 0;

  document.querySelectorAll(".skill-row").forEach((row) => {
    const stat = row.dataset.stat;
    const statMod = mods[stat] ?? 0;
    const isProf = row.querySelector(".prof-cb")?.checked;
    const isExp = row.querySelector(".exp-cb")?.checked;

    let total = statMod;
    if (isProf) total += prof;
    if (isExp) total += prof;
    if (!isProf && !isExp && isJackOfAllTrades) total += halfProf;

    const valElem = row.querySelector(".skill-val");
    if (valElem) valElem.textContent = formatSigned(total);

    if (row.id === "row_perc") percBonus = total;
    if (row.id === "row_ins") insBonus = total;
    if (row.id === "row_inv") invBonus = total;
  });

  const passPercEl = document.getElementById("passivePerception");
  if (passPercEl) passPercEl.textContent = 10 + percBonus;

  const passInsEl = document.getElementById("passiveInsight");
  if (passInsEl) passInsEl.textContent = 10 + insBonus;

  const passInvEl = document.getElementById("passiveInvestigation");
  if (passInvEl) passInvEl.textContent = 10 + invBonus;

  if (document.getElementById("autoCalcSpellStatsCb")?.checked) {
    syncSpellStatsFromAbility(true);
  }
  const { mod: spellCastMod } = getSpellcastingAbilityInfo();
  syncSmartWeaponsInPlace(mods, prof, spellCastMod);
  if (typeof updatePactSlotPips === "function") updatePactSlotPips();
  updateAttunementCounter();
  updateWealthAndEncumbrance();
  updateXpBar();
  refreshConditionEffects();
  updateConcentrationBanner();
  updateTabCounters();
  filterSkillsMatrix();
}

/* ==========================================================================
   DYNAMIC SECTION RENDERERS
   ========================================================================== */

function getWeaponAmmoOptionsHtml(selectedAmmo = "") {
  const names = (Array.isArray(myCustomResources) ? myCustomResources : [])
    .map((r) => stripRichHtmlToPlainText(r?.name || ""))
    .filter(Boolean);
  const unique = Array.from(new Set(names));
  if (selectedAmmo && !unique.some((n) => n.toLowerCase() === selectedAmmo.toLowerCase())) {
    unique.push(selectedAmmo);
  }
  const opts = unique.map((n) => {
    const sel = n.toLowerCase() === (selectedAmmo || "").toLowerCase() ? "selected" : "";
    return `<option value="${escapeHtml(n)}" ${sel}>Ammo: ${escapeHtml(n)}</option>`;
  });
  return `<option value="">No Ammo Link</option>${opts.join("")}`;
}

function renderWeapons() {
  const container = document.getElementById("weaponsContainer");
  if (!container) return;

  if (!Array.isArray(myCharacterWeapons)) {
    myCharacterWeapons = [];
  }

  while (myCharacterWeapons.length < 2) {
    myCharacterWeapons.push({ name: "", ability: "str", prof: true, magic: 0, atk: "", dmg: "", type: "", notes: "", ammoResName: "" });
  }

  container.innerHTML = myCharacterWeapons.map((wpn, idx) => {
    const abil = wpn.ability || (wpn.atk ? "manual" : "str");
    const isProf = wpn.prof !== false;
    const magic = parseInt(wpn.magic, 10) || 0;
    const ammoName = wpn.ammoResName || "";
    return `
      <div class="attack-entry weapon-row-card" data-index="${idx}">
        <span class="save-field wpn-field wpn-name-input wpn-main-name rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="name" data-placeholder="Weapon...">${formatRichTextForDisplay(wpn.name || "")}</span>
        <div class="wpn-cell-with-roll wpn-atk-cell">
          <input type="text" class="save-field wpn-field wpn-atk-input center" data-prop="atk" value="${escapeHtml(wpn.atk || "")}" placeholder="Atk" title="Attack bonus (for example +5)" />
          <button type="button" class="wpn-roll-btn wpn-roll-atk-btn" data-index="${idx}" title="Roll Weapon Attack">d20</button>
        </div>
        <div class="wpn-cell-with-roll wpn-dmg-cell">
          <span class="save-field wpn-field wpn-dmg-input center rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="dmg" data-placeholder="1d8+3">${formatRichTextForDisplay(wpn.dmg || "")}</span>
          <button type="button" class="wpn-roll-btn wpn-roll-dmg-btn" data-index="${idx}" title="Roll Weapon Damage (doubles dice after Nat 20)">dmg</button>
        </div>
        <span class="save-field wpn-field wpn-type-input center rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="type" data-placeholder="Type...">${formatRichTextForDisplay(wpn.type || "")}</span>
        <button type="button" class="weapon-delete-btn" data-index="${idx}" title="Delete weapon">&times;</button>
        <div class="weapon-smart-bar">
          <select class="wpn-mini-select wpn-smart-select" data-prop="ability" title="Attack / Damage Ability">
            <option value="manual" ${abil === "manual" ? "selected" : ""}>Custom</option>
            <option value="str" ${abil === "str" ? "selected" : ""}>STR</option>
            <option value="dex" ${abil === "dex" ? "selected" : ""}>DEX</option>
            <option value="finesse" ${abil === "finesse" ? "selected" : ""}>FIN</option>
            <option value="spell" ${abil === "spell" ? "selected" : ""}>SPELL</option>
          </select>
          <label class="wpn-prof-toggle" title="Add Proficiency Bonus to Attack Roll">
            <input type="checkbox" class="wpn-smart-cb" data-prop="prof" ${isProf ? "checked" : ""} />
            <span>Prof</span>
          </label>
          <select class="wpn-mini-select wpn-smart-select" data-prop="magic" title="Magic Weapon Enhancement (+0 to +3)">
            <option value="0" ${magic === 0 ? "selected" : ""}>+0</option>
            <option value="1" ${magic === 1 ? "selected" : ""}>+1</option>
            <option value="2" ${magic === 2 ? "selected" : ""}>+2</option>
            <option value="3" ${magic === 3 ? "selected" : ""}>+3</option>
          </select>
          <select class="wpn-ammo-select wpn-smart-select" data-prop="ammoResName" title="Link Ammo Counter from Custom Trackers">
            ${getWeaponAmmoOptionsHtml(ammoName)}
          </select>
          <span class="save-field wpn-field wpn-notes-input rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="notes" data-placeholder="Properties / Notes...">${formatRichTextForDisplay(wpn.notes || "")}</span>
        </div>
      </div>
    `;
  }).join("");

  const lvl = Math.min(20, Math.max(1, parseInt(document.getElementById("charLevel")?.value, 10) || 1));
  const prof = getProfBonus(lvl);
  const mods = {};
  ["str", "dex", "con", "int", "wis", "cha"].forEach((s) => {
    mods[s] = getModifier(parseInt(document.getElementById(`attr_${s}`)?.value, 10) || 10);
  });
  const { mod: spellMod } = getSpellcastingAbilityInfo();
  syncSmartWeaponsInPlace(mods, prof, spellMod);
  refreshConditionEffects();
}

function renderCustomResources() {
  const container = document.getElementById("customResourcesList");
  if (!container) return;

  if (!Array.isArray(myCustomResources)) myCustomResources = [];

  if (myCustomResources.length === 0) {
    container.innerHTML = `<span style="font-size: 0.78rem; color: var(--text-dim); font-style: italic;">No custom trackers yet. Click "+ Add Counter" to track Arrows, Bardic Inspiration, Luck, or Channel Divinity.</span>`;
    return;
  }

  container.innerHTML = myCustomResources.map((res, idx) => `
    <div class="custom-res-card" data-index="${idx}">
      <span class="custom-res-name custom-res-field rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="name" data-placeholder="Resource...">${formatRichTextForDisplay(res.name || "")}</span>
      <div class="custom-res-controls">
        <select class="custom-res-rest-select custom-res-field" data-prop="restType" title="Recovery schedule">
          <option value="short" ${res.restType === "short" ? "selected" : ""}>SR</option>
          <option value="long" ${!res.restType || res.restType === "long" ? "selected" : ""}>LR</option>
          <option value="manual" ${res.restType === "manual" ? "selected" : ""}>Manual</option>
        </select>
        <input type="number" class="custom-res-input custom-res-field" data-prop="cur" value="${res.cur ?? 0}" />
        <span style="color: var(--text-dim); font-weight: 800;">/</span>
        <input type="number" class="custom-res-input custom-res-field" data-prop="max" value="${res.max ?? 0}" />
        <button type="button" class="custom-res-del" data-index="${idx}" title="Remove tracker">&times;</button>
      </div>
    </div>
  `).join("");

  document.querySelectorAll("#weaponsContainer .wpn-ammo-select").forEach((sel) => {
    const idx = parseInt(sel.closest(".attack-entry")?.dataset.index, 10);
    const curVal = myCharacterWeapons[idx]?.ammoResName || sel.value || "";
    sel.innerHTML = getWeaponAmmoOptionsHtml(curVal);
  });
}

function renderStructuredInventory() {
  const container = document.getElementById("structuredInventoryList");
  if (!container) return;

  if (!Array.isArray(myStructuredInventory)) myStructuredInventory = [];

  if (myStructuredInventory.length === 0) {
    container.innerHTML = `<p style="font-size: 0.8rem; color: var(--text-dim); font-style: italic; padding: 0.4rem 0;">No individual weight-tracked items yet. Click "+ Add Item" to calculate encumbrance automatically.</p>`;
    updateWealthAndEncumbrance();
    return;
  }

  const query = (document.getElementById("filterInventoryInput")?.value || "").toLowerCase().trim();
  const { attunedNames } = updateAttunementCounter();

  container.innerHTML = myStructuredInventory.map((item, idx) => {
    const plainName = stripRichHtmlToPlainText(item.name || "");
    const visible = !query || plainName.toLowerCase().includes(query);
    const isAttuned = Boolean(plainName && attunedNames.includes(plainName.toLowerCase()));
    const isBagged = Boolean(item.ignoreWeight);
    return `
      <div class="inv-item-row" draggable="false" data-index="${idx}" style="${visible ? "" : "display: none;"}">
        <span class="inv-drag-handle" title="Drag to reorder">&#8942;&#8942;</span>
        <input type="checkbox" class="inv-item-field" data-prop="equipped" ${item.equipped ? "checked" : ""} title="Equipped / Carried" />
        <span class="inv-item-field rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="name" data-placeholder="Item name...">${formatRichTextForDisplay(item.name || "")}</span>
        <input type="number" class="inv-item-field center" data-prop="qty" value="${item.qty ?? 1}" min="0" title="Quantity" placeholder="Qty" />
        <input type="number" class="inv-item-field center" data-prop="weight" value="${item.weight ?? 0}" min="0" step="0.5" title="Weight (lbs per item)" placeholder="lbs" />
        <button type="button" class="inv-action-mini-btn inv-attune-btn ${isAttuned ? "active" : ""}" data-index="${idx}" title="${isAttuned ? "Unattune item" : "Attune item (max 3 slots)"}">A</button>
        <button type="button" class="inv-action-mini-btn inv-bag-btn ${isBagged ? "active" : ""}" data-index="${idx}" title="${isBagged ? "Stored in Bag of Holding (weight excluded)" : "Exclude weight (Bag of Holding / Stored)"}">B</button>
        <button type="button" class="weapon-delete-btn inv-item-delete" data-index="${idx}" title="Remove item">&times;</button>
      </div>
    `;
  }).join("");

  attachCardDragReorder({
    containerId: "structuredInventoryList",
    cardSelector: ".inv-item-row",
    handleSelector: ".inv-drag-handle",
    getList: () => myStructuredInventory,
    render: renderStructuredInventory
  });
  updateWealthAndEncumbrance();
}

function renderCompanions() {
  const container = document.getElementById("companionsList");
  if (!container) return;

  if (!Array.isArray(myCompanions)) myCompanions = [];

  if (myCompanions.length === 0) {
    container.innerHTML = `<p style="grid-column: 1 / -1; font-size: 0.88rem; color: var(--text-dim); font-style: italic; padding: 2rem 0; text-align: center;">No companions, familiars, mounts, or creatures added yet. Click "+ Add Creature" above to create a statblock.</p>`;
    return;
  }

  container.innerHTML = myCompanions.map((comp, idx) => `
    <div class="companion-card" data-index="${idx}">
      <div class="trait-card-header">
        <span class="trait-name-input companion-field rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="name" data-placeholder="Creature Name (e.g. Owl Familiar, Dire Wolf)">${formatRichTextForDisplay(comp.name || "")}</span>
        <button type="button" class="trait-card-delete companion-delete-btn" data-index="${idx}" title="Delete creature">&times;</button>
      </div>
      <div class="trait-type-wrap">
        <span class="trait-type-input companion-field rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="type" data-placeholder="Type &amp; CR">${formatRichTextForDisplay(comp.type || "Beast / Familiar")}</span>
      </div>
      <div class="comp-stats-row">
        <div class="comp-stat-pill">
          <label>AC</label>
          <input type="number" class="companion-field" data-prop="ac" value="${comp.ac ?? 12}" />
        </div>
        <div class="comp-stat-pill">
          <label>Hit Points</label>
          <div class="comp-hp-controls">
            <button type="button" class="comp-hp-step" data-index="${idx}" data-delta="-1" title="-1 HP">-</button>
            <input type="text" class="companion-field" data-prop="hp" value="${escapeHtml(comp.hp || "10 / 10")}" placeholder="15 / 15" />
            <button type="button" class="comp-hp-step" data-index="${idx}" data-delta="1" title="+1 HP">+</button>
          </div>
        </div>
        <div class="comp-stat-pill">
          <label>Speed</label>
          <span class="companion-field rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="speed" data-placeholder="30 ft., fly 60 ft.">${formatRichTextForDisplay(comp.speed || "30 ft.")}</span>
        </div>
      </div>
      <div class="trait-desc-input companion-field rich-text-editor" contenteditable="true" role="textbox" aria-multiline="true" data-rich-editor="true" data-prop="notes" data-placeholder="STR 10 DEX 14 CON 12... Attacks, Keen Senses, Flyby, Pack Tactics...">${formatRichTextForDisplay(comp.notes || "")}</div>
      <div class="comp-card-actions">
        <button type="button" class="btn btn-outline btn-xs comp-roll-btn" data-index="${idx}" title="Roll attack or check parsed from notes">Roll Action</button>
        <button type="button" class="btn btn-gold-subtle btn-xs comp-spawn-map-btn" data-index="${idx}" title="Place token on Tactical Map VTT">Spawn Token on Map</button>
      </div>
    </div>
  `).join("");
}

function renderMyTraits() {
  const container = document.getElementById("traitsList");
  if (!container) return;

  updateTabCounters();

  if (myCharacterTraits.length === 0) {
    container.innerHTML = `<p style="grid-column: 1 / -1; font-size: 0.88rem; color: var(--text-dim); font-style: italic; padding: 2rem 0; text-align: center;">No abilities added yet. Click "+ Add Ability" above to browse the compendium.</p>`;
    return;
  }

  const searchQuery = (document.getElementById("filterTraitsInput")?.value || "").toLowerCase().trim();

  container.innerHTML = myCharacterTraits.map((trait, idx) => {
    if (!trait) return "";
    const isExpanded = !!trait.isExpanded;
    const tName = stripRichHtmlToPlainText(trait.name).toLowerCase();
    const tType = stripRichHtmlToPlainText(trait.type || "FEATURE").toLowerCase();
    const tDesc = stripRichHtmlToPlainText(trait.desc).toLowerCase();

    let matchesCat = true;
    if (activeTraitCategoryFilter === "class") matchesCat = tType.includes("class");
    else if (activeTraitCategoryFilter === "racial") matchesCat = tType.includes("rac") || tType.includes("species");
    else if (activeTraitCategoryFilter === "feat") matchesCat = tType.includes("feat");

    const matchesSearch = !searchQuery || tName.includes(searchQuery) || tType.includes(searchQuery) || tDesc.includes(searchQuery);
    const hiddenStyle = (matchesCat && matchesSearch) ? "" : "display: none;";
    const maxUses = parseInt(trait.maxUses, 10) || 0;
    const curUses = Math.min(maxUses, Math.max(0, parseInt(trait.curUses ?? maxUses, 10) || 0));
    const restType = trait.restType || "long";

    const usesHtml = maxUses > 0
      ? `
        <div class="trait-uses-group" data-index="${idx}">
          <button type="button" class="trait-use-btn trait-use-step" data-index="${idx}" data-delta="-1" title="Spend 1 use">-</button>
          <input type="number" class="trait-uses-input trait-uses-cur" data-index="${idx}" value="${curUses}" min="0" max="${maxUses}" title="Current uses" />
          <span style="font-size:0.68rem;color:var(--text-dim);">/</span>
          <input type="number" class="trait-uses-input trait-uses-max" data-index="${idx}" value="${maxUses}" min="0" title="Max uses" />
          <button type="button" class="trait-use-btn trait-use-step" data-index="${idx}" data-delta="1" title="Recover 1 use">+</button>
          <select class="trait-rest-select" data-index="${idx}" title="Recovery schedule">
            <option value="short" ${restType === "short" ? "selected" : ""}>SR</option>
            <option value="long" ${restType === "long" ? "selected" : ""}>LR</option>
            <option value="dawn" ${restType === "dawn" ? "selected" : ""}>Dawn</option>
            <option value="none" ${restType === "none" ? "selected" : ""}>Man</option>
          </select>
        </div>
      `
      : `<button type="button" class="trait-use-btn trait-track-uses-btn" data-index="${idx}" style="width:auto;padding:0 0.45rem;" title="Add resource charge tracker to this feature">+ Uses</button>`;

    return `
      <div class="trait-card ${isExpanded ? "expanded" : ""}" draggable="false" data-index="${idx}" style="${hiddenStyle}">
        <div class="trait-card-header">
          <span class="trait-name-input custom-trait-field rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="name" data-placeholder="Ability Name">${formatRichTextForDisplay(trait.name || "")}</span>
          <div class="trait-card-actions">
            <span class="trait-drag-handle spell-drag-handle" title="Drag to reorder" aria-label="Drag to reorder">&#8942;&#8942;</span>
            <button class="trait-card-delete" data-index="${idx}" type="button" title="Delete ability">&times;</button>
          </div>
        </div>
        <div class="trait-card-meta">
          <div class="spell-meta-badge trait-meta-badge">
            <span class="trait-type-input spell-meta-input custom-trait-field center rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="type" data-placeholder="Class, Race, Feat...">${formatRichTextForDisplay(trait.type || "FEATURE")}</span>
          </div>
        </div>
        <div class="trait-desc-input custom-trait-field rich-text-editor" contenteditable="true" role="textbox" aria-multiline="true" data-rich-editor="true" data-prop="desc" data-placeholder="Ability description and rules...">${formatRichTextForDisplay(trait.desc || "")}</div>
        <div class="trait-card-footer">
          <div class="card-footer-left">${usesHtml}</div>
          <div class="card-footer-right">
            <button type="button" class="trait-expand-btn">
              ${isExpanded ? "Collapse" : "Expand"}
              <span class="trait-expand-icon">${isExpanded ? "&blacktriangle;" : "&blacktriangledown;"}</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  attachTraitDragEvents();
}

function parseSpellBaseLevel(spell) {
  if (typeof spell?.level === "number" && !Number.isNaN(spell.level)) return spell.level;
  const txt = stripRichHtmlToPlainText(spell?.type || spell?.levelTag || "").toLowerCase();
  if (txt.includes("cantrip") || /\b0\b/.test(txt)) return 0;
  const m = txt.match(/\b([1-9])(?:st|nd|rd|th)?\b/);
  return m ? parseInt(m[1], 10) : 0;
}

function spellIsConcentration(spell) {
  if (typeof spell?.concentration === "boolean") return spell.concentration;
  const dur = stripRichHtmlToPlainText(spell?.duration || "").toLowerCase();
  return dur.includes("concentration");
}

function spellIsRitual(spell) {
  if (typeof spell?.ritual === "boolean") return spell.ritual;
  const meta = (stripRichHtmlToPlainText(spell?.type || "") + " " + stripRichHtmlToPlainText(spell?.casting_time || "")).toLowerCase();
  return meta.includes("ritual");
}

function syncPreparedSpellsCount() {
  const prepEl = document.getElementById("preparedCur");
  if (!prepEl || document.activeElement === prepEl) return;
  const count = (myCharacterSpells || []).reduce((sum, sp) => {
    if (!sp || !sp.prepared) return sum;
    return parseSpellBaseLevel(sp) > 0 ? sum + 1 : sum;
  }, 0);
  prepEl.value = count;
}

function updatePactSlotPips() {
  const pipsBox = document.getElementById("pactSlotsPips");
  if (!pipsBox) return;
  const cur = Math.max(0, parseInt(document.getElementById("pactSlotsCur")?.value, 10) || 0);
  const max = Math.max(0, parseInt(document.getElementById("pactSlotsMax")?.value, 10) || 0);
  if (max === 0) {
    pipsBox.innerHTML = '<span style="font-size:0.62rem;color:var(--text-dim);">No Pact</span>';
    return;
  }
  let html = "";
  for (let i = 0; i < Math.min(8, max); i++) {
    const avail = i < cur;
    html += `<span class="slot-pip pact-slot-pip ${avail ? "active" : ""}" data-pact-pip-idx="${i}" title="${avail ? "Expend Pact Slot" : "Recover Pact Slot"}"></span>`;
  }
  pipsBox.innerHTML = html;
}

function renderMySpells() {
  const container = document.getElementById("spellsList");
  if (!container) return;

  updateTabCounters();
  syncPreparedSpellsCount();

  if (myCharacterSpells.length === 0) {
    container.innerHTML = `<p style="grid-column: 1 / -1; font-size: 0.88rem; color: var(--text-dim); text-align: center; font-style: italic; padding: 1.5rem 0;">No spells added yet. Click "+ Add Spell" above to browse the compendium.</p>`;
    return;
  }

  const searchQ = (document.getElementById("filterSpellbookInput")?.value || "").toLowerCase().trim();
  const activeConc = getPlainTextFieldValue(document.getElementById("spellConcentration")).toLowerCase();

  container.innerHTML = myCharacterSpells.map((spell, idx) => {
    if (!spell) return "";
    const typeVal = spell.type || spell.levelTag || "Cantrip";
    const descVal = Array.isArray(spell.desc) ? spell.desc.join("\n\n") : (spell.desc || "");
    const sName = spell.name || "";
    const sPlainName = stripRichHtmlToPlainText(sName);
    const typePlain = stripRichHtmlToPlainText(typeVal);
    const descPlain = stripRichHtmlToPlainText(descVal);
    const isConcentrating = activeConc && sPlainName.toLowerCase() === activeConc;
    const isPrepared = !!spell.prepared;
    const isConcSpell = spellIsConcentration(spell);
    const isRitualSpell = spellIsRitual(spell);
    const baseLvl = parseSpellBaseLevel(spell);

    let matchesLvl = true;
    const lowerType = typePlain.toLowerCase();
    if (activeSpellLevelFilter === "cantrip") {
      matchesLvl = baseLvl === 0;
    } else if (activeSpellLevelFilter === "5") {
      matchesLvl = baseLvl >= 5;
    } else if (activeSpellLevelFilter === "prepared") {
      matchesLvl = isPrepared;
    } else if (activeSpellLevelFilter === "concentration") {
      matchesLvl = isConcSpell;
    } else if (activeSpellLevelFilter === "ritual") {
      matchesLvl = isRitualSpell;
    } else if (activeSpellLevelFilter !== "all") {
      matchesLvl = String(baseLvl) === activeSpellLevelFilter || lowerType.includes(activeSpellLevelFilter);
    }

    const matchesSearch = !searchQ ||
      sPlainName.toLowerCase().includes(searchQ) ||
      lowerType.includes(searchQ) ||
      descPlain.toLowerCase().includes(searchQ);

    const isExpanded = !!spell.isExpanded;
    const hiddenStyle = (matchesLvl && matchesSearch) ? "" : "display: none;";

    return `
      <div class="spell-card ${isExpanded ? "expanded" : ""}" draggable="false" data-index="${idx}" style="${hiddenStyle}">
        <div class="spell-card-header">
          <span class="spell-custom-title-input custom-spell-field rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="name" data-placeholder="Spell Name">${formatRichTextForDisplay(sName)}</span>
          <div class="spell-card-actions">
            <button type="button" class="spell-conc-btn ${isConcentrating ? "active" : ""}" data-spell-name="${escapeHtml(sPlainName)}" title="Set as active concentration spell">
              ${isConcentrating ? "Concentrating" : "Concentrate"}
            </button>
            <span class="spell-drag-handle" title="Drag to reorder" aria-label="Drag to reorder">&#8942;&#8942;</span>
            <button class="spell-card-delete" data-index="${idx}" type="button" title="Delete spell">&times;</button>
          </div>
        </div>
        <div class="spell-card-meta">
          <div class="spell-meta-badge">
            <span class="spell-meta-input custom-spell-field center rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="type" data-placeholder="Level / Type">${formatRichTextForDisplay(typeVal)}</span>
          </div>
          <div class="spell-meta-badge">
            <span class="spell-meta-input custom-spell-field center rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="casting_time" data-placeholder="1 Action">${formatRichTextForDisplay(spell.casting_time || "")}</span>
          </div>
          <div class="spell-meta-badge">
            <span class="spell-meta-input custom-spell-field center rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="range" data-placeholder="30 ft">${formatRichTextForDisplay(spell.range || "")}</span>
          </div>
          <div class="spell-meta-badge">
            <span class="spell-meta-input custom-spell-field center rich-text-single" contenteditable="true" role="textbox" aria-multiline="false" data-rich-editor="true" data-single-line="true" data-prop="duration" data-placeholder="Instant">${formatRichTextForDisplay(spell.duration || "")}</span>
          </div>
        </div>
        <div class="spell-custom-desc-textarea custom-spell-field rich-text-editor" contenteditable="true" role="textbox" aria-multiline="true" data-rich-editor="true" data-prop="desc" data-placeholder="Spell description and effects...">${formatRichTextForDisplay(descVal)}</div>
        <div class="trait-card-footer">
          <div class="card-footer-left">
            <label class="spell-prep-toggle ${isPrepared ? "is-prepared" : ""}" title="${baseLvl === 0 ? "Cantrip (always ready)" : "Toggle Prepared"}">
              <input type="checkbox" class="spell-prep-cb" data-index="${idx}" ${isPrepared ? "checked" : ""} />
              <span>Prep</span>
            </label>
            <button type="button" class="spell-tag-chip ${isConcSpell ? "active" : ""}" data-spell-tag="concentration" data-index="${idx}" title="Concentration tag">C</button>
            <button type="button" class="spell-tag-chip ${isRitualSpell ? "active" : ""}" data-spell-tag="ritual" data-index="${idx}" title="Ritual tag">R</button>
          </div>
          <div class="card-footer-right">
            <button type="button" class="spell-cast-btn" data-index="${idx}" title="Cast Spell / Upcast">Cast</button>
            <button type="button" class="spell-expand-btn">
              ${isExpanded ? "Collapse" : "Expand"}
              <span class="trait-expand-icon">${isExpanded ? "&blacktriangle;" : "&blacktriangledown;"}</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  attachSpellDragEvents();
}

function closeCastSpellPopover() {
  const pop = document.getElementById("castSpellPopover");
  if (pop) pop.hidden = true;
  castPopoverState = null;
}

function buildScaledSpellDice(spell, baseLvl, castLvl) {
  const descPlain = stripRichHtmlToPlainText(Array.isArray(spell?.desc) ? spell.desc.join(" ") : (spell?.desc || ""));
  const diceMatch = descPlain.match(/\b(\d+)d(\d+)\b/i);
  const { mod: spellMod } = getSpellcastingAbilityInfo();
  const isHeal = /\b(regains|heal|healing|hit points)\b/i.test(descPlain);
  const addMod = /\bspellcasting ability modifier\b/i.test(descPlain) ? spellMod : 0;

  let baseFormula = "";
  if (diceMatch) {
    let diceCount = parseInt(diceMatch[1], 10);
    const dieSides = parseInt(diceMatch[2], 10);
    if (baseLvl === 0) {
      const charLvl = Math.min(20, Math.max(1, parseInt(document.getElementById("charLevel")?.value, 10) || 1));
      const tier = charLvl >= 17 ? 4 : (charLvl >= 11 ? 3 : (charLvl >= 5 ? 2 : 1));
      if (diceCount === 1) diceCount = tier;
    } else if (castLvl > baseLvl) {
      const upScaleMatch = descPlain.match(/increases by (\d+)d(\d+) for each slot level/i);
      if (upScaleMatch && parseInt(upScaleMatch[2], 10) === dieSides) {
        diceCount += parseInt(upScaleMatch[1], 10) * (castLvl - baseLvl);
      }
    }
    baseFormula = `${diceCount}d${dieSides}${addMod > 0 ? `+${addMod}` : (addMod < 0 ? addMod : "")}`;
  }
  const needsAtkRoll = /\b(melee|ranged)?\s*spell attack\b/i.test(descPlain);
  return { baseFormula, needsAtkRoll, isHeal };
}

function openCastSpellPopover(spellIdx, anchorEl) {
  const spell = myCharacterSpells[spellIdx];
  const pop = document.getElementById("castSpellPopover");
  const titleEl = document.getElementById("castPopTitle");
  const bodyEl = document.getElementById("castPopBody");
  if (!spell || !pop || !bodyEl) return;

  const sName = stripRichHtmlToPlainText(spell.name) || "Spell";
  const baseLvl = parseSpellBaseLevel(spell);
  const isRitual = spellIsRitual(spell);
  castPopoverState = { spellIdx };

  if (titleEl) titleEl.textContent = `Cast ${sName}`;

  const buttons = [];
  if (baseLvl === 0) {
    buttons.push(`<button type="button" class="cast-slot-option" data-cast-mode="cantrip" data-cast-lvl="0">Cast Cantrip (At Will)</button>`);
  } else {
    for (let lvl = baseLvl; lvl <= 9; lvl++) {
      const cur = parseInt(document.getElementById(`slot${lvl}_cur`)?.value, 10) || 0;
      const max = parseInt(document.getElementById(`slot${lvl}_max`)?.value, 10) || 0;
      if (max > 0 || lvl === baseLvl) {
        const upTxt = lvl > baseLvl ? ` (Upcast)` : "";
        buttons.push(`
          <button type="button" class="cast-slot-option" data-cast-mode="slot" data-cast-lvl="${lvl}" ${cur <= 0 ? "disabled" : ""}>
            Lvl ${lvl}${upTxt} (${cur}/${max})
          </button>
        `);
      }
    }
    const pactMax = parseInt(document.getElementById("pactSlotsMax")?.value, 10) || 0;
    const pactCur = parseInt(document.getElementById("pactSlotsCur")?.value, 10) || 0;
    const pactLvl = parseInt(document.getElementById("pactSlotLevel")?.value, 10) || 1;
    if (pactMax > 0) {
      const usable = pactCur > 0 && pactLvl >= baseLvl;
      buttons.push(`
        <button type="button" class="cast-slot-option" data-cast-mode="pact" data-cast-lvl="${pactLvl}" ${usable ? "" : "disabled"}>
          Pact L${pactLvl} (${pactCur}/${pactMax})
        </button>
      `);
    }
    if (isRitual) {
      buttons.push(`<button type="button" class="cast-slot-option" data-cast-mode="ritual" data-cast-lvl="${baseLvl}">Cast as Ritual (+10m, Free)</button>`);
    }
  }

  bodyEl.innerHTML = `<div class="cast-slot-grid">${buttons.join("")}</div>`;
  pop.hidden = false;

  if (anchorEl && anchorEl.getBoundingClientRect) {
    const rect = anchorEl.getBoundingClientRect();
    const top = Math.min(window.innerHeight - 210, Math.max(12, rect.bottom + 6));
    const left = Math.min(window.innerWidth - 332, Math.max(12, rect.left - 80));
    pop.style.top = `${top}px`;
    pop.style.left = `${left}px`;
  }
}

function executeSpellCast(spellIdx, mode, castLvl, confirmedOverwrite = false) {
  const spell = myCharacterSpells[spellIdx];
  if (!spell) return;

  const sName = stripRichHtmlToPlainText(spell.name) || "Spell";
  const isConc = spellIsConcentration(spell);
  const concEl = document.getElementById("spellConcentration");
  const currentConc = concEl ? getPlainTextFieldValue(concEl) : "";

  if (isConc && currentConc && currentConc.toLowerCase() !== sName.toLowerCase() && !confirmedOverwrite) {
    const bodyEl = document.getElementById("castPopBody");
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="cast-conc-warn">
          <span>You are already concentrating on <strong>${escapeHtml(currentConc)}</strong>. Replace it with <strong>${escapeHtml(sName)}</strong>?</span>
          <div style="display:flex;gap:0.35rem;justify-content:flex-end;">
            <button type="button" class="btn btn-ghost btn-xs" id="castConcCancelBtn">Cancel</button>
            <button type="button" class="btn btn-primary btn-xs" id="castConcConfirmBtn" data-cast-mode="${escapeHtml(mode)}" data-cast-lvl="${castLvl}">Switch &amp; Cast</button>
          </div>
        </div>
      `;
    }
    return;
  }

  let slotTag = "Cantrip";
  if (mode === "slot") {
    const curEl = document.getElementById(`slot${castLvl}_cur`);
    const cur = parseInt(curEl?.value, 10) || 0;
    if (cur <= 0) {
      showStatus(`No Level ${castLvl} spell slots remaining!`);
      return;
    }
    curEl.value = cur - 1;
    updateSlotPips(castLvl);
    slotTag = `Level ${castLvl} Slot`;
  } else if (mode === "pact") {
    const pCurEl = document.getElementById("pactSlotsCur");
    const cur = parseInt(pCurEl?.value, 10) || 0;
    if (cur <= 0) {
      showStatus("No Pact Magic slots remaining!");
      return;
    }
    pCurEl.value = cur - 1;
    updatePactSlotPips();
    slotTag = `Pact Magic (L${castLvl})`;
  } else if (mode === "ritual") {
    slotTag = "Ritual";
  }

  if (isConc && concEl) {
    setFieldInputValue(concEl, sName);
    updateConcentrationBanner();
  }

  const baseLvl = parseSpellBaseLevel(spell);
  const { baseFormula, needsAtkRoll, isHeal } = buildScaledSpellDice(spell, baseLvl, castLvl);
  const rollParts = [];
  if (needsAtkRoll) {
    const atkBonus = parseInt(document.getElementById("spellAtkBonus")?.value, 10) || 0;
    applyConditionRollMode("attack");
    const atkRes = performD20Roll(atkBonus, `${sName} Atk`);
    rollParts.push(`Atk: ${atkRes.total}`);
  }
  if (baseFormula && typeof rollCustomFormula === "function") {
    const dmgRes = rollCustomFormula(baseFormula, `${sName} ${isHeal ? "Heal" : "Effect"}`);
    if (dmgRes && typeof dmgRes.total !== "undefined") {
      rollParts.push(`${isHeal ? "Heal" : "Roll"} (${baseFormula}): ${dmgRes.total}`);
    }
  }

  const summary = `Cast ${sName} [${slotTag}]${rollParts.length ? " — " + rollParts.join(", ") : ""}`;
  if (!rollParts.length) addDiceHistory(sName, slotTag);
  const activeRoom = typeof getActiveChatRoomCode === "function" ? getActiveChatRoomCode() : "";
  if (activeRoom && typeof sendPartyChatMessage === "function") {
    sendPartyChatMessage(`✨ ${summary}`, "chat").catch(() => {});
  }

  closeCastSpellPopover();
  renderMySpells();
  saveSheet(true);
  showStatus(summary, 3200);
}

function attachCardDragReorder({ containerId, cardSelector, handleSelector, getList, render }) {
  const container = document.getElementById(containerId);
  if (!container || container.dataset.dragDelegated === "true") return;
  container.dataset.dragDelegated = "true";

  let draggedIndex = null;

  const clearCardDraggables = () => {
    container.querySelectorAll(`${cardSelector}[draggable="true"]`).forEach((c) => {
      c.setAttribute("draggable", "false");
    });
  };

  container.addEventListener("pointerdown", (e) => {
    const card = e.target.closest(cardSelector);
    if (!card || !container.contains(card)) return;
    if (e.target.closest(handleSelector)) {
      card.setAttribute("draggable", "true");
    } else {
      card.setAttribute("draggable", "false");
    }
  });

  container.addEventListener("pointerup", clearCardDraggables);
  document.addEventListener("pointerup", clearCardDraggables);

  container.addEventListener("dragstart", (e) => {
    const card = e.target.closest(cardSelector);
    if (!card || !container.contains(card)) return;
    if (
      card.getAttribute("draggable") !== "true" ||
      ["INPUT", "TEXTAREA", "BUTTON"].includes(e.target.tagName) ||
      e.target.closest?.('[data-rich-editor="true"]')
    ) {
      e.preventDefault();
      return;
    }
    draggedIndex = parseInt(card.dataset.index, 10);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
    card.style.opacity = "0.4";
  });

  container.addEventListener("dragend", (e) => {
    const card = e.target.closest(cardSelector);
    if (card) {
      card.style.opacity = "1";
      card.setAttribute("draggable", "false");
    }
    container.querySelectorAll(cardSelector).forEach((c) => c.classList.remove("drag-over"));
    draggedIndex = null;
  });

  container.addEventListener("dragover", (e) => {
    const card = e.target.closest(cardSelector);
    if (!card || !container.contains(card)) return;
    e.preventDefault();
    card.classList.add("drag-over");
  });

  container.addEventListener("dragleave", (e) => {
    const card = e.target.closest(cardSelector);
    if (!card || !container.contains(card)) return;
    if (e.relatedTarget && card.contains(e.relatedTarget)) return;
    card.classList.remove("drag-over");
  });

  container.addEventListener("drop", (e) => {
    const card = e.target.closest(cardSelector);
    if (!card || !container.contains(card)) return;
    e.preventDefault();
    card.classList.remove("drag-over");
    if (draggedIndex === null) return;
    const targetIndex = parseInt(card.dataset.index, 10);
    if (draggedIndex === targetIndex) return;

    const list = getList();
    if (!Array.isArray(list)) return;
    const moved = list.splice(draggedIndex, 1)[0];
    list.splice(targetIndex, 0, moved);
    draggedIndex = null;
    saveSheet(false);
    render();
  });
}

function attachTraitDragEvents() {
  attachCardDragReorder({
    containerId: "traitsList",
    cardSelector: ".trait-card",
    handleSelector: ".trait-drag-handle",
    getList: () => myCharacterTraits,
    render: renderMyTraits
  });
}

function attachSpellDragEvents() {
  attachCardDragReorder({
    containerId: "spellsList",
    cardSelector: ".spell-card",
    handleSelector: ".spell-drag-handle",
    getList: () => myCharacterSpells,
    render: renderMySpells
  });
}

function renderSpellSlotGrid(savedFields = null) {
  const container = document.getElementById("slotsGridContainer");
  if (!container) return;

  const suffixes = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
  let html = "";

  for (let lvl = 1; lvl <= 9; lvl++) {
    const curVal = savedFields
      ? (parseInt(savedFields[`slot${lvl}_cur`], 10) || 0)
      : (parseInt(document.getElementById(`slot${lvl}_cur`)?.value, 10) || 0);
    const maxVal = savedFields
      ? (parseInt(savedFields[`slot${lvl}_max`], 10) || 0)
      : (parseInt(document.getElementById(`slot${lvl}_max`)?.value, 10) || 0);

    let pipsHtml = "";
    for (let i = 0; i < maxVal; i++) {
      const isAvailable = i < curVal;
      pipsHtml += `<span class="slot-pip ${isAvailable ? "active" : ""}" data-slot-lvl="${lvl}" data-pip-idx="${i}" title="${isAvailable ? "Click to Expend Slot" : "Click to Recover Slot"}"></span>`;
    }

    html += `
      <div class="slot-tile" data-slot-lvl="${lvl}">
        <span class="slot-level">${suffixes[lvl - 1]}</span>
        <div class="slot-pips-container">
          ${pipsHtml || '<span style="font-size:0.65rem; color: var(--text-dim);">No Slots</span>'}
        </div>
        <div class="slot-counter">
          <input type="number" id="slot${lvl}_cur" class="save-field slot-input center" value="${curVal}" min="0" />
          <span class="slot-divider">/</span>
          <input type="number" id="slot${lvl}_max" class="save-field slot-input center" value="${maxVal}" min="0" />
        </div>
      </div>
    `;
  }
  container.innerHTML = html;
}

function updateSlotPips(lvl) {
  const tile = document.querySelector(`.slot-tile[data-slot-lvl="${lvl}"]`);
  if (!tile) return;
  const cur = parseInt(document.getElementById(`slot${lvl}_cur`)?.value, 10) || 0;
  const max = parseInt(document.getElementById(`slot${lvl}_max`)?.value, 10) || 0;
  const pipsBox = tile.querySelector(".slot-pips-container");
  if (!pipsBox) return;

  let pipsHtml = "";
  for (let i = 0; i < max; i++) {
    const isAvailable = i < cur;
    pipsHtml += `<span class="slot-pip ${isAvailable ? "active" : ""}" data-slot-lvl="${lvl}" data-pip-idx="${i}" title="${isAvailable ? "Click to Expend Slot" : "Click to Recover Slot"}"></span>`;
  }
  pipsBox.innerHTML = pipsHtml || '<span style="font-size:0.65rem; color: var(--text-dim);">No Slots</span>';
}

function renderAvatar() {
  const imgEl = document.getElementById("charAvatarImg");
  const placeholderEl = document.getElementById("avatarPlaceholder");
  if (!imgEl || !placeholderEl) return;

  if (myCharacterAvatar) {
    imgEl.src = myCharacterAvatar;
    imgEl.style.display = "block";
    placeholderEl.style.display = "none";
  } else {
    imgEl.src = "";
    imgEl.style.display = "none";
    placeholderEl.style.display = "flex";
  }
}

/* ==========================================================================
   DICE ENGINE (ADVANTAGE / DISADVANTAGE, CRITS & LIVE PARTY BROADCAST)
   ========================================================================== */

let sharedAudioCtx = null;

function isAudioMuted() {
  return localStorage.getItem(SOUND_MUTED_KEY) === "true";
}

function getAudioToggleSvg(muted) {
  if (muted) {
    return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`;
  }
  return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
}

function getSharedAudioCtx() {
  try {
    if (!sharedAudioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch (e) {
    return null;
  }
}

function playSynthTone(freqStart, freqEnd, duration = 0.14, type = "triangle", gainPeak = 0.06, delay = 0) {
  if (isAudioMuted()) return;
  const ctx = getSharedAudioCtx();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
    }
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch (e) {}
}

function playDiceSound(kind = "roll") {
  if (isAudioMuted()) return;
  if (kind === "crit") {
    playSynthTone(523.25, 523.25, 0.16, "triangle", 0.08, 0);
    playSynthTone(659.25, 659.25, 0.18, "triangle", 0.08, 0.07);
    playSynthTone(783.99, 1046.5, 0.34, "sine", 0.09, 0.14);
  } else if (kind === "fumble") {
    playSynthTone(196, 110, 0.28, "sawtooth", 0.05, 0);
  } else {
    playSynthTone(320, 220, 0.05, "triangle", 0.04, 0);
    playSynthTone(410, 260, 0.06, "triangle", 0.04, 0.04);
  }
}

function playRestSound(mode = "short") {
  if (isAudioMuted()) return;
  if (mode === "long") {
    playSynthTone(392.0, 392.0, 0.22, "sine", 0.06, 0);
    playSynthTone(493.88, 493.88, 0.24, "sine", 0.06, 0.1);
    playSynthTone(587.33, 587.33, 0.35, "sine", 0.06, 0.2);
  } else {
    playSynthTone(440, 554.37, 0.22, "sine", 0.05, 0);
  }
}

function doubleDamageDiceFormula(formulaStr) {
  return String(formulaStr || "").replace(/(\d*)d(\d+)/gi, (_, cnt, sides) => {
    const n = Math.max(1, parseInt(cnt || "1", 10) || 1);
    return `${n * 2}d${sides}`;
  });
}

function performD20Roll(bonus = 0, label = "Roll") {
  const r1 = Math.floor(Math.random() * 20) + 1;
  const r2 = Math.floor(Math.random() * 20) + 1;

  let chosen = r1;
  let rollDetail = `${r1}`;

  if (currentDiceMode === "adv") {
    chosen = Math.max(r1, r2);
    rollDetail = `ADV [${r1}, ${r2}] = ${chosen}`;
  } else if (currentDiceMode === "dis") {
    chosen = Math.min(r1, r2);
    rollDetail = `DIS [${r1}, ${r2}] = ${chosen}`;
  }

  const total = chosen + bonus;
  const bonusStr = bonus !== 0 ? (bonus > 0 ? ` + ${bonus}` : ` - ${Math.abs(bonus)}`) : "";
  const formulaRepr = `1d20${bonus !== 0 ? (bonus > 0 ? `+${bonus}` : `${bonus}`) : ""}${currentDiceMode !== "norm" ? " " + currentDiceMode : ""}`;

  playDiceSound(chosen === 20 ? "crit" : (chosen === 1 ? "fumble" : "roll"));
  updateDiceBadgeDisplay(total, `${label} (${rollDetail}${bonusStr})`, chosen === 20, chosen === 1);
  addDiceHistory(`${label} (${rollDetail}${bonusStr})`, total, { formula: formulaRepr, label });
  return { chosen, total };
}

function updateDiceBadgeDisplay(total, captionText = "Result", isCritSuccess = false, isCritFail = false) {
  const out = document.getElementById("rollResult");
  const cap = document.getElementById("rollDetailCaption");
  const badge = document.getElementById("diceResultBadge");

  // Normalize any uppercase 'D' in dice formulas like 1D100 -> 1d100
  const normalizedCap = (captionText || "").replace(/(\d+)D(\d+)/g, "$1d$2");

  if (out) out.textContent = total;
  if (cap) {
    if (isCritSuccess) cap.textContent = "NATURAL 20!";
    else if (isCritFail) cap.textContent = "NATURAL 1!";
    else cap.textContent = normalizedCap.length > 22 ? normalizedCap.slice(0, 22) + "…" : normalizedCap;
  }

  if (badge) {
    badge.classList.remove("crit-success", "crit-fail", "dice-pop-anim");
    void badge.offsetWidth; // Reflow to restart animation smoothly
    badge.classList.add("dice-pop-anim");
    if (isCritSuccess) badge.classList.add("crit-success");
    else if (isCritFail) badge.classList.add("crit-fail");
  }
}

function toggleDiceRoller(forceState) {
  const bar = document.getElementById("diceStationBar");
  const btn = document.getElementById("floatingD20RollerBtn");
  if (!bar) return;

  if (typeof forceState === "boolean") {
    isDiceRollerOpen = forceState;
  } else {
    isDiceRollerOpen = !isDiceRollerOpen;
  }

  document.body.classList.toggle("dice-dock-open", isDiceRollerOpen);

  if (isDiceRollerOpen) {
    bar.classList.add("open");
    if (btn) {
      btn.classList.add("active");
      btn.setAttribute("aria-expanded", "true");
    }
  } else {
    bar.classList.remove("open");
    if (btn) {
      btn.classList.remove("active");
      btn.setAttribute("aria-expanded", "false");
    }
  }
}

function rollCustomFormula(formulaStr, customLabel = "") {
  let raw = (formulaStr || "").trim().toLowerCase();
  if (!raw) return null;

  let modeOverride = null;
  if (/\badv\b/.test(raw)) {
    modeOverride = "adv";
    raw = raw.replace(/\badv\b/g, "").trim();
  } else if (/\bdis\b/.test(raw)) {
    modeOverride = "dis";
    raw = raw.replace(/\bdis\b/g, "").trim();
  }

  const expr = raw.replace(/\s+/g, "");
  if (!expr) return null;

  // Handle pure single d20 +/- N cleanly through performD20Roll
  const singleD20 = expr.match(/^1?d20([+-]\d+)?$/);
  if (singleD20 && !modeOverride) {
    const bonus = singleD20[1] ? parseInt(singleD20[1], 10) : 0;
    return performD20Roll(bonus, customLabel || expr);
  }
  if (singleD20 && modeOverride) {
    const prevMode = currentDiceMode;
    currentDiceMode = modeOverride;
    const bonus = singleD20[1] ? parseInt(singleD20[1], 10) : 0;
    const res = performD20Roll(bonus, customLabel || `${expr} (${modeOverride.toUpperCase()})`);
    currentDiceMode = prevMode;
    updateDiceModeUI();
    return res;
  }

  // Compound expression tokenizer: supports e.g. 1d8+1d6+4, 4d6kh3, 2d20kl1-1
  const terms = expr.match(/[+-]?[^+-]+/g);
  if (!terms || terms.length === 0) {
    showStatus("Invalid dice formula. Use formats like: 2d6+4, 1d8+1d6+3, or 4d6kh3", 3600);
    return null;
  }

  let total = 0;
  const detailParts = [];
  for (const term of terms) {
    const sign = term.startsWith("-") ? -1 : 1;
    const body = term.replace(/^[+-]/, "");
    const diceMatch = body.match(/^(\d*)d(\d+)(?:k([hl])(\d+))?$/);
    if (diceMatch) {
      const count = Math.min(100, Math.max(1, parseInt(diceMatch[1] || "1", 10)));
      const sides = Math.max(2, parseInt(diceMatch[2], 10));
      const keepKind = diceMatch[3] || null;
      const keepCount = diceMatch[4] ? Math.min(count, Math.max(1, parseInt(diceMatch[4], 10))) : count;

      const rolls = [];
      for (let i = 0; i < count; i++) {
        rolls.push(Math.floor(Math.random() * sides) + 1);
      }
      let kept = [...rolls];
      if (keepKind === "h") {
        kept = [...rolls].sort((a, b) => b - a).slice(0, keepCount);
      } else if (keepKind === "l") {
        kept = [...rolls].sort((a, b) => a - b).slice(0, keepCount);
      }
      const termSum = kept.reduce((s, n) => s + n, 0) * sign;
      total += termSum;
      const keepTxt = keepKind ? `k${keepKind}${keepCount}` : "";
      const prefix = sign < 0 ? "-" : (detailParts.length > 0 ? "+" : "");
      detailParts.push(`${prefix}${count}d${sides}${keepTxt}[${rolls.join(",")}${keepKind ? "→" + kept.join(",") : ""}]`);
    } else if (/^\d+$/.test(body)) {
      const num = parseInt(body, 10) * sign;
      total += num;
      const prefix = num < 0 ? "" : (detailParts.length > 0 ? "+" : "");
      detailParts.push(`${prefix}${num}`);
    } else {
      showStatus("Invalid dice term '" + body + "'. Try 1d8+1d6+4 or 4d6kh3.", 3600);
      return null;
    }
  }

  const labelPrefix = customLabel ? `${customLabel}: ` : "";
  const detail = `${labelPrefix}${detailParts.join(" ")}`;
  playDiceSound("roll");
  updateDiceBadgeDisplay(total, customLabel || expr);
  addDiceHistory(detail, total, { formula: formulaStr, label: customLabel });
  return { total, detail };
}

function saveDiceHistoryForChar() {
  try {
    localStorage.setItem(DICE_HIST_KEY_PREFIX + activeCharId, JSON.stringify(diceRollHistory.slice(0, 25)));
  } catch (e) {}
}

function loadDiceHistoryForChar() {
  try {
    const raw = localStorage.getItem(DICE_HIST_KEY_PREFIX + activeCharId);
    diceRollHistory = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(diceRollHistory)) diceRollHistory = [];
  } catch (e) {
    diceRollHistory = [];
  }
  renderDiceHistory();
}

function addDiceHistory(desc, total, meta = {}) {
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const charName = getPlainTextFieldValue(document.getElementById("charName")) || "Adventurer";

  const entry = {
    desc,
    total,
    time,
    formula: meta.formula || "",
    label: meta.label || ""
  };
  diceRollHistory.unshift(entry);
  if (diceRollHistory.length > 25) diceRollHistory.pop();
  saveDiceHistoryForChar();
  renderDiceHistory();

  lastBroadcastRoll = {
    charName,
    desc,
    total: String(total),
    timestamp: Date.now()
  };

  if (db && connectedCampaignRoom && activeCharId) {
    if (!activeDMRoomCode || activeDMRoomCode !== connectedCampaignRoom) {
      db.collection("campaigns")
        .doc(connectedCampaignRoom)
        .collection("members")
        .doc(activeCharId)
        .set({ lastRoll: lastBroadcastRoll, updatedAt: Date.now() }, { merge: true })
        .catch(() => {});
    }
  }

  const autoShare = document.getElementById("autoShareRollsCb")?.checked || localStorage.getItem(AUTO_SHARE_ROLLS_KEY) === "true";
  const chatRoom = typeof getActiveChatRoomCode === "function" ? getActiveChatRoomCode() : "";
  if (autoShare && chatRoom && !meta.skipAutoShare && typeof sendPartyChatMessage === "function") {
    sendPartyChatMessage(`🎲 rolled ${desc} → **${total}**`, "roll").catch(() => {});
  }
}

function renderDiceHistory() {
  const container = document.getElementById("diceHistoryList");
  if (!container) return;

  if (diceRollHistory.length === 0) {
    container.innerHTML = `<span class="dice-history-empty">No rolls logged yet.</span>`;
    return;
  }

  container.innerHTML = diceRollHistory.map((item, idx) => `
    <div class="dice-history-item" data-hist-idx="${idx}">
      <span class="dice-history-desc">${escapeHtml(item.desc)} <small style="color: var(--text-dim);">(${item.time})</small></span>
      <div class="dice-hist-btns">
        <span class="dice-history-val">${escapeHtml(String(item.total))}</span>
        ${item.formula ? `<button type="button" class="dice-hist-action-btn dice-hist-reroll-btn" data-hist-idx="${idx}" title="Re-roll">↻</button>` : ""}
        <button type="button" class="dice-hist-action-btn dice-hist-share-btn" data-hist-idx="${idx}" title="Share roll to Party Chat" aria-label="Share roll to Party Chat"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg></button>
      </div>
    </div>
  `).join("");
}

function renderConditionChips() {
  document.querySelectorAll(".cond-chip").forEach((chip) => {
    const cond = chip.dataset.cond;
    if (myActiveConditions.includes(cond)) chip.classList.add("active");
    else chip.classList.remove("active");

    const effect = CONDITION_EFFECTS[cond];
    chip.title = effect?.notes?.length ? effect.notes.join(" • ") : "";
  });
}

function renderBlurredPills() {
  document.querySelectorAll("[data-blur-id]").forEach((el) => {
    const blurId = el.dataset.blurId;
    if (myBlurredPills.includes(blurId)) el.classList.add("blurred");
    else el.classList.remove("blurred");
  });
}

/* ==========================================================================
   ROSTER, LOCALSTORAGE & FIREBASE CLOUD SYNC
   ========================================================================== */

function getRoster() {
  try {
    return JSON.parse(localStorage.getItem(ROSTER_STORAGE_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function extractFullCharacterPayload(charData) {
  const f = charData.fields || {};

  const stats = ["str", "dex", "con", "int", "wis", "cha"];
  const attributes = {};
  stats.forEach((s) => {
    const score = parseInt(f[`attr_${s}`], 10) || 10;
    const mod = getModifier(score);
    const save = f[`save_${s}`] ? mod + getProfBonus(parseInt(f.charLevel, 10) || 1) : mod;
    attributes[s] = { score, mod, save, isSaveProf: !!f[`save_${s}`] };
  });

  const spellSlots = {};
  for (let lvl = 1; lvl <= 9; lvl++) {
    spellSlots[lvl] = {
      cur: parseInt(f[`slot${lvl}_cur`], 10) || 0,
      max: parseInt(f[`slot${lvl}_max`], 10) || 0
    };
  }

  const curHp = parseInt(f.curHp, 10) || 0;
  const maxHp = parseInt(f.maxHp, 10) || 10;
  const tempHp = parseInt(f.tempHp, 10) || 0;

  const charLevelVal = parseInt(f.charLevel, 10) || 1;
  const profVal = getProfBonus(charLevelVal);
  const dexModVal = attributes.dex ? attributes.dex.mod : 0;
  const initMiscVal = parseInt(f.initBonusMod, 10) || 0;
  const isJack = !!f.jackOfAllTradesCb;
  const initTotalVal = dexModVal + initMiscVal + (isJack ? Math.floor(profVal / 2) : 0);

  const payload = {
    id: activeCharId,
    ownerUid: auth?.currentUser?.uid || "anon",
    name: stripRichHtmlToPlainText(charData.name) || "Unnamed Adventurer",
    charClass: stripRichHtmlToPlainText(f.charClass),
    charSubclass: stripRichHtmlToPlainText(f.charSubclass),
    classLevels: getNormalizedClassLevels(),
    charRace: stripRichHtmlToPlainText(f.charRace),
    charBackground: stripRichHtmlToPlainText(f.charBackground),
    charAlignment: stripRichHtmlToPlainText(f.charAlignment),
    level: charLevelVal,
    proficiency: profVal,
    initiative: initTotalVal,
    avatar: myCharacterAvatar || "",
    hp: { cur: curHp, max: maxHp, temp: tempHp },
    ac: parseInt(f.ac, 10) || 10,
    speed: parseInt(f.charSpeed, 10) || 30,
    deathSaves: {
      succ: parseInt(f.deathSucc, 10) || 0,
      fail: parseInt(f.deathFail, 10) || 0
    },
    classPoints: {
      cur: parseInt(f.classPtsCur, 10) || 0,
      max: parseInt(f.classPtsMax, 10) || 0
    },
    hitDice: {
      cur: f.hitDiceCur || "1",
      max: f.hitDiceMax || "1"
    },
    attributes,
    spellSlots,
    spells: myCharacterSpells || [],
    traits: myCharacterTraits || [],
    weapons: myCharacterWeapons || [],
    customResources: myCustomResources || [],
    structuredInventory: myStructuredInventory || [],
    companions: myCompanions || [],
    conditions: myActiveConditions || [],
    concentration: stripRichHtmlToPlainText(f.spellConcentration),
    otherProfs: f.otherProfs || "",
    passivePerception: parseInt(document.getElementById("passivePerception")?.textContent, 10) || 10,
    passiveInsight: parseInt(document.getElementById("passiveInsight")?.textContent, 10) || 10,
    passiveInvestigation: parseInt(document.getElementById("passiveInvestigation")?.textContent, 10) || 10,
    inspiration: stripRichHtmlToPlainText(f.charInspiration),
    heroicInspiration: !!f.heroicInspirationToggle,
    attunedItems: [1, 2, 3]
      .filter((i) => !!f[`attune_cb_${i}`] && stripRichHtmlToPlainText(f[`attune_item_${i}`]))
      .map((i) => stripRichHtmlToPlainText(f[`attune_item_${i}`])),
    initiativeRoll: typeof window._latestInitiativeRoll === "number" ? window._latestInitiativeRoll : null,
    updatedAt: Date.now()
  };

  if (lastBroadcastRoll) {
    payload.lastRoll = lastBroadcastRoll;
  }

  return payload;
}

async function ensureAuthenticated() {
  if (!auth) return;
  if (!auth.currentUser) {
    try {
      await auth.signInAnonymously();
    } catch (e) {
      // Unauthenticated access to campaign rooms and party features is fully supported
    }
  }
}

function getOfflineSyncQueue() {
  try {
    const parsed = JSON.parse(localStorage.getItem(OFFLINE_SYNC_QUEUE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveOfflineSyncQueue(queue) {
  try {
    localStorage.setItem(OFFLINE_SYNC_QUEUE_KEY, JSON.stringify((queue || []).slice(-12)));
  } catch (e) {}
  updateNetworkBadgeSyncState();
}

function enqueueOfflineSync(roomCode, charId, charData) {
  if (!roomCode || !charId || !charData) return;
  const q = getOfflineSyncQueue().filter((x) => !(x.room === roomCode && x.charId === charId));
  q.push({ room: roomCode, charId, charData, queuedAt: Date.now() });
  saveOfflineSyncQueue(q);
}

function removeOfflineSyncEntry(roomCode, charId) {
  const q = getOfflineSyncQueue();
  const next = q.filter((x) => !(x.room === roomCode && x.charId === charId));
  if (next.length !== q.length) saveOfflineSyncQueue(next);
}

function updateNetworkBadgeSyncState() {
  const badge = document.getElementById("networkStatusBadge");
  const text = document.getElementById("networkStatusText");
  const isOnline = navigator.onLine;
  const pendingCount = getOfflineSyncQueue().length;
  if (badge) {
    badge.classList.toggle("online", isOnline && pendingCount === 0);
    badge.classList.toggle("offline", !isOnline);
    badge.classList.toggle("unsynced", isOnline && pendingCount > 0);
    badge.title = !isOnline
      ? `Offline Mode (${pendingCount} queued updates)`
      : (pendingCount > 0 ? `${pendingCount} unsynced cloud update(s) pending` : "Network status: Online (PWA Ready)");
  }
  if (text) {
    if (!isOnline) text.textContent = pendingCount > 0 ? `Offline (${pendingCount})` : "Offline";
    else text.textContent = pendingCount > 0 ? `Unsynced (${pendingCount})` : "Online";
  }
}

async function flushOfflineSyncQueue() {
  if (!db || !navigator.onLine) return;
  const queue = getOfflineSyncQueue();
  if (queue.length === 0) return;

  await ensureAuthenticated();
  const remaining = [];
  for (const item of queue) {
    try {
      const payload = extractFullCharacterPayload(item.charData);
      await db.collection("campaigns").doc(item.room).collection("members").doc(item.charId).set(payload, { merge: true });
    } catch (e) {
      remaining.push(item);
    }
  }
  saveOfflineSyncQueue(remaining);
  if (remaining.length < queue.length) {
    showStatus("Synced queued offline changes to party room!");
  }
}

async function syncToLiveCampaign(charData) {
  if (!connectedCampaignRoom || !charData) return;
  // If the user is currently hosting this room as the DM, do not sync character as a player
  if (activeDMRoomCode && activeDMRoomCode === connectedCampaignRoom) return;

  if (!db || !navigator.onLine) {
    enqueueOfflineSync(connectedCampaignRoom, activeCharId, charData);
    return;
  }

  try {
    await ensureAuthenticated();
    const payload = extractFullCharacterPayload(charData);
    await db.collection("campaigns").doc(connectedCampaignRoom).collection("members").doc(activeCharId).set(payload, { merge: true });
    removeOfflineSyncEntry(connectedCampaignRoom, activeCharId);
  } catch (err) {
    console.error("Live party sync queued due to error:", err);
    enqueueOfflineSync(connectedCampaignRoom, activeCharId, charData);
  }
}

async function syncRosterToCloud(roster) {
  if (!currentUser || !db) return;
  try {
    await db.collection("users").doc(currentUser.uid).set({
      roster: roster,
      updatedAt: Date.now()
    }, { merge: true });
  } catch (err) {
    console.error("Cloud sync failed:", err);
  }
}

function saveRoster(roster) {
  try {
    localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(roster));
  } catch (err) {
    console.error("Local storage save error:", err);
    showStatus("Storage Full: Could not save locally!");
  }
  syncRosterToCloud(roster);
}

function getCurrentSheetData() {
  const fields = {};
  document.querySelectorAll(".save-field").forEach((field) => {
    if (field.id) {
      fields[field.id] = field.type === "checkbox" ? field.checked : getFieldInputValue(field);
    }
  });
  return fields;
}

function saveSheet(quiet = false) {
  const roster = getRoster();
  const fields = getCurrentSheetData();
  const name = stripRichHtmlToPlainText(fields.charName) || "Unnamed Character";
  const charClass = stripRichHtmlToPlainText(fields.charClass);
  const subclass = stripRichHtmlToPlainText(fields.charSubclass);
  const level = fields.charLevel || 1;

  const classLabel = subclass ? `${subclass} ${charClass}`.trim() : charClass;

  const charRecord = {
    id: activeCharId,
    name: name,
    summary: classLabel ? `${classLabel} (Lvl ${level})` : `Level ${level}`,
    updatedAt: Date.now(),
    avatar: myCharacterAvatar,
    fields: fields,
    spells: myCharacterSpells,
    traits: myCharacterTraits,
    weapons: myCharacterWeapons,
    customResources: myCustomResources,
    structuredInventory: myStructuredInventory,
    companions: myCompanions,
    conditions: myActiveConditions,
    classLevels: myClassLevels,
    blurredPills: myBlurredPills,
    handouts: myHandouts,
    claimedHandouts: myClaimedHandoutIds
  };

  roster[activeCharId] = charRecord;
  saveRoster(roster);
  localStorage.setItem(ACTIVE_CHAR_ID_KEY, activeCharId);
  syncToLiveCampaign(charRecord);
  if (typeof sendSessionHeartbeat === "function") sendSessionHeartbeat();
  if (!quiet) showStatus("Saved!");
}

function resetSaveFieldsToDefaults() {
  document.querySelectorAll(".save-field").forEach((field) => {
    if (field.type === "checkbox") field.checked = false;
    else if (field.id === "charLevel") field.value = 1;
    else if (field.id === "ac" || field.id === "curHp" || field.id === "maxHp") field.value = 10;
    else if (field.classList.contains("attr-input")) field.value = 10;
    else if (field.id === "charSpeed") field.value = 30;
    else if (field.id === "hitDiceCur" || field.id === "hitDiceMax") field.value = 1;
    else if (field.id === "hitDieSize") field.value = 8;
    else if (
      field.classList.contains("hitdice-input") ||
      field.classList.contains("coin-input") ||
      field.classList.contains("slot-input") ||
      field.classList.contains("death-input") ||
      field.classList.contains("res-input") ||
      field.classList.contains("exhaustion-input") ||
      field.id === "tempHp" ||
      field.id === "initBonusMod"
    ) field.value = 0;
    else setFieldInputValue(field, "");
  });
}

function resetTransientCombatUI() {
  if (typeof setManualDiceMode === "function") setManualDiceMode("norm");
  lastRollCategory = null;
  lastRollAttr = null;
  if (typeof closeConcentrationCheckPrompt === "function") closeConcentrationCheckPrompt();
  if (typeof closeConditionExplainer === "function") closeConditionExplainer();
  if (typeof hideRichTextToolbar === "function") hideRichTextToolbar();
}

function applyCharacterData(charData) {
  if (!charData) return;
  const fields = charData.fields || {};
  isApplyingLoadedCharacter = true;

  resetSaveFieldsToDefaults();
  resetTransientCombatUI();
  renderSpellSlotGrid(fields);

  Object.keys(fields).forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      if (el.type === "checkbox") el.checked = !!fields[id];
      else setFieldInputValue(el, fields[id] ?? "");
    }
  });

  // Migrate legacy Hit Dice strings (e.g. "d10" or "2d10" in hitDiceMax) cleanly into #hitDieSize
  const hdMaxEl = document.getElementById("hitDiceMax");
  const hdSizeEl = document.getElementById("hitDieSize");
  if (hdMaxEl && typeof hdMaxEl.value === "string" && hdMaxEl.value.toLowerCase().includes("d")) {
    const match = hdMaxEl.value.toLowerCase().match(/(\d*)d(\d+)/);
    if (match) {
      const countPart = parseInt(match[1], 10) || parseInt(fields.charLevel, 10) || 1;
      const diePart = match[2];
      hdMaxEl.value = countPart;
      if (hdSizeEl && ["6", "8", "10", "12"].includes(diePart)) {
        hdSizeEl.value = diePart;
      }
    }
  }

  myCharacterAvatar = charData.avatar || "";
  myCharacterSpells = charData.spells || [];
  myCharacterTraits = charData.traits || [];
  myCustomResources = charData.customResources || [];
  myStructuredInventory = charData.structuredInventory || [];
  myCompanions = charData.companions || [];
  myActiveConditions = Array.isArray(charData.conditions) ? charData.conditions : [];
  myBlurredPills = charData.blurredPills || [];
  myClassLevels = Array.isArray(charData.classLevels) ? charData.classLevels : [];
  myHandouts = charData.handouts || [];
  myClaimedHandoutIds = charData.claimedHandouts || [];
  myCharacterWeapons = charData.weapons && charData.weapons.length >= 2 ? charData.weapons : [
    { name: "", ability: "str", prof: true, magic: 0, atk: "", dmg: "", type: "", notes: "", ammoResName: "" },
    { name: "", ability: "str", prof: true, magic: 0, atk: "", dmg: "", type: "", notes: "", ammoResName: "" }
  ];

  loadDiceHistoryForChar();
  renderAvatar();
  renderWeapons();
  renderCustomResources();
  renderStructuredInventory();
  renderCompanions();
  renderMySpells();
  renderMyTraits();
  renderConditionChips();
  renderBlurredPills();
  renderHandoutsGrid();
  lastSyncedHitDiceLevel = Math.min(20, Math.max(1, parseInt(fields.charLevel, 10) || 1));
  isApplyingLoadedCharacter = false;
  recalculateAll();
  syncToLiveCampaign(charData);
}

function loadSheet() {
  const roster = getRoster();
  if (roster[activeCharId]) {
    applyCharacterData(roster[activeCharId]);
  } else {
    const keys = Object.keys(roster);
    if (keys.length > 0) {
      activeCharId = keys[0];
      localStorage.setItem(ACTIVE_CHAR_ID_KEY, activeCharId);
      applyCharacterData(roster[activeCharId]);
    } else {
      loadDiceHistoryForChar();
      renderSpellSlotGrid();
      recalculateAll();
      renderAvatar();
      renderWeapons();
      renderCustomResources();
      renderStructuredInventory();
      renderCompanions();
      renderMySpells();
      renderMyTraits();
      renderConditionChips();
      renderBlurredPills();
      renderHandoutsGrid();
    }
  }
}

function resetSheet() {
  activeCharId = "char_" + Date.now();
  localStorage.setItem(ACTIVE_CHAR_ID_KEY, activeCharId);

  resetSaveFieldsToDefaults();
  resetTransientCombatUI();

  myCharacterAvatar = "";
  myCharacterSpells = [];
  myCharacterTraits = [];
  myCustomResources = [];
  myStructuredInventory = [];
  myCompanions = [];
  myActiveConditions = [];
  myBlurredPills = [];
  myClassLevels = [];
  myHandouts = [];
  myClaimedHandoutIds = [];
  myCharacterWeapons = [
    { name: "", ability: "str", prof: true, magic: 0, atk: "", dmg: "", type: "", notes: "", ammoResName: "" },
    { name: "", ability: "str", prof: true, magic: 0, atk: "", dmg: "", type: "", notes: "", ammoResName: "" }
  ];
  diceRollHistory = [];
  saveDiceHistoryForChar();
  lastWeaponCritIndex = null;

  renderSpellSlotGrid();
  renderAvatar();
  renderDiceHistory();
  renderWeapons();
  renderCustomResources();
  renderStructuredInventory();
  renderCompanions();
  renderMySpells();
  renderMyTraits();
  renderConditionChips();
  renderBlurredPills();
  renderHandoutsGrid();
  lastSyncedHitDiceLevel = 1;
  recalculateAll();
  saveSheet(false);
  showStatus("New Sheet Created!");
}

function switchMainTab(targetId) {
  if (!targetId) return;
  document.querySelectorAll(".main-tab").forEach((b) => {
    if (b.dataset.target === targetId) b.classList.add("active");
    else b.classList.remove("active");
  });
  document.querySelectorAll(".tab-page").forEach((p) => {
    if (p.id === targetId) p.classList.add("active");
    else p.classList.remove("active");
  });
  if (targetId === "tab-journal") {
    localStorage.setItem(HANDOUTS_SEEN_KEY, String(Date.now()));
    const jBadge = document.getElementById("journalUnreadBadge");
    if (jBadge) jBadge.style.display = "none";
  }
  if (targetId === "tab-owlbear") {
    if (typeof updatePartyMapSyncUI === "function") updatePartyMapSyncUI();
    if (typeof updateOwlbearVitalsHUD === "function") updateOwlbearVitalsHUD();
    if (typeof resizeAndRenderOwlbearCanvas === "function") {
      requestAnimationFrame(() => {
        if (!vttCameraInitialized) {
          resetVttCameraToFit();
        }
        resizeAndRenderOwlbearCanvas();
      });
    }
  }
}

function closeModal(modalId) {
  document.getElementById(modalId)?.classList.remove("open");
}

function closeAllModals() {
  document.querySelectorAll(".modal-backdrop.open").forEach((m) => m.classList.remove("open"));
  if (typeof activeConfirmCancelCallback === "function") {
    const cb = activeConfirmCancelCallback;
    activeConfirmCallback = null;
    activeConfirmCancelCallback = null;
    cb();
  }
}

let activeConfirmCallback = null;
let activeConfirmCancelCallback = null;

function openConfirmModal({
  title = "Confirm Action",
  message = "Are you sure?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  inputPlaceholder = "",
  defaultValue = "",
  selectOptions = null,
  onConfirm = null,
  onCancel = null
} = {}) {
  const modal = document.getElementById("confirmActionModal");
  const titleEl = document.getElementById("confirmActionTitle");
  const msgEl = document.getElementById("confirmActionMessage");
  const okBtn = document.getElementById("confirmActionAcceptBtn");
  const cancelBtn = document.getElementById("confirmActionCancelBtn");
  if (!modal || !msgEl || !okBtn) {
    if (onConfirm) onConfirm("");
    return;
  }

  activeConfirmCallback = onConfirm;
  activeConfirmCancelCallback = onCancel;
  if (titleEl) titleEl.textContent = title;
  okBtn.textContent = confirmLabel;
  if (cancelBtn) {
    cancelBtn.style.display = cancelLabel ? "" : "none";
    cancelBtn.textContent = cancelLabel || "Cancel";
  }

  let bodyHtml = `<span>${escapeHtml(message)}</span>`;
  if (Array.isArray(selectOptions) && selectOptions.length > 0) {
    const optsHtml = selectOptions.map((o) => `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`).join("");
    bodyHtml += `<select id="confirmActionDynamicSelect" class="handout-form-input" style="margin-top:0.65rem;width:100%;">${optsHtml}</select>`;
  } else if (inputPlaceholder) {
    bodyHtml += `<input type="text" id="confirmActionDynamicInput" class="handout-form-input" style="margin-top:0.65rem;width:100%;" placeholder="${escapeHtml(inputPlaceholder)}" value="${escapeHtml(defaultValue)}" />`;
  }
  msgEl.innerHTML = bodyHtml;
  modal.classList.add("open");
  const dynFocus = document.getElementById("confirmActionDynamicInput") || document.getElementById("confirmActionDynamicSelect") || okBtn;
  setTimeout(() => dynFocus?.focus(), 20);
}

function openConfirmModalAsync(opts = {}) {
  return new Promise((resolve) => {
    openConfirmModal({
      ...opts,
      onConfirm: (val) => resolve(val === undefined ? true : val),
      onCancel: () => resolve(null)
    });
  });
}

function renderCharList() {
  const container = document.getElementById("charList");
  if (!container) return;
  const roster = getRoster();
  const keys = Object.keys(roster);

  if (keys.length === 0) {
    container.innerHTML = `<p class="loading-text" style="color: var(--text-dim); font-style: italic;">No saved characters found.</p>`;
    return;
  }

  container.innerHTML = keys.map((id) => {
    const char = roster[id];
    const isActive = id === activeCharId;
    return `
      <div class="char-item-row" data-id="${id}">
        <div class="char-item-info">
          <span class="char-item-name">${escapeHtml(char.name || "Unnamed Character")}</span>
          <span class="char-item-sub">${escapeHtml(char.summary || "")}</span>
        </div>
        <div class="char-actions">
          <button type="button" class="char-select-btn ${isActive ? "active" : ""}">${isActive ? "Active" : "Select"}</button>
          <button type="button" class="char-delete-btn" title="Delete character">&times;</button>
        </div>
      </div>
    `;
  }).join("");
}

function renderClassDropdown(filter = "") {
  const dropdown = document.getElementById("classDropdown");
  if (!dropdown) return;
  const q = filter.toLowerCase().trim();
  const filtered = DND_CLASSES.filter((c) => c.toLowerCase().includes(q));

  if (filtered.length === 0) {
    dropdown.innerHTML = `<div class="dropdown-item" style="color: var(--text-dim); cursor:default;">No classes match</div>`;
    return;
  }

  dropdown.innerHTML = filtered.map((c) => `
    <div class="dropdown-item select-class-item" role="option" tabindex="-1" data-name="${escapeHtml(c)}">${escapeHtml(c)}</div>
  `).join("");
}

function renderRaceDropdown(filter = "") {
  const dropdown = document.getElementById("raceDropdown");
  if (!dropdown) return;
  const q = filter.toLowerCase().trim();

  let html = "";
  DND_RACES_CATALOG.forEach((group) => {
    const subMatches = group.subraces.filter((s) => s.toLowerCase().includes(q));
    const raceMatches = group.race.toLowerCase().includes(q);

    if (raceMatches || subMatches.length > 0) {
      html += `<div class="dropdown-header-item">${escapeHtml(group.race)}</div>`;
      if (!q || raceMatches) {
        html += `<div class="dropdown-item select-race-item" role="option" tabindex="-1" data-name="${escapeHtml(group.race)}">${escapeHtml(group.race)} (Base)</div>`;
      }
      const listToDisplay = q && !raceMatches ? subMatches : group.subraces;
      listToDisplay.forEach((sub) => {
        if (sub !== group.race) {
          html += `<div class="dropdown-item subrace-item select-race-item" role="option" tabindex="-1" data-name="${escapeHtml(sub)}">${escapeHtml(sub)}</div>`;
        }
      });
    }
  });

  dropdown.innerHTML = html || `<div class="dropdown-item" style="color: var(--text-dim); cursor:default;">No races match</div>`;
}

function renderSubclassDropdown(filter = "") {
  const dropdown = document.getElementById("subclassDropdown");
  if (!dropdown) return;
  const q = filter.toLowerCase().trim();
  const activeClass = getPlainTextFieldValue(document.getElementById("charClass"));
  const classSubs = typeof getSubclassesForClass === "function" ? getSubclassesForClass(activeClass) : [];

  let html = "";
  if (classSubs.length > 0) {
    const filtered = classSubs.filter((s) => !q || s.toLowerCase().includes(q));
    if (filtered.length > 0) {
      html += `<div class="dropdown-header-item">${escapeHtml(activeClass)} Subclasses</div>`;
      html += filtered.map((s) => `<div class="dropdown-item select-subclass-item" role="option" tabindex="-1" data-name="${escapeHtml(s)}">${escapeHtml(s)}</div>`).join("");
    }
  } else if (typeof DND_SUBCLASS_CATALOG === "object") {
    Object.entries(DND_SUBCLASS_CATALOG).forEach(([clsName, subs]) => {
      const matches = Object.keys(subs).filter((s) => !q || s.toLowerCase().includes(q) || clsName.toLowerCase().includes(q));
      if (matches.length > 0) {
        html += `<div class="dropdown-header-item">${escapeHtml(clsName)}</div>`;
        html += matches.map((s) => `<div class="dropdown-item select-subclass-item" role="option" tabindex="-1" data-name="${escapeHtml(s)}" data-class="${escapeHtml(clsName)}">${escapeHtml(s)}</div>`).join("");
      }
    });
  }

  dropdown.innerHTML = html || `<div class="dropdown-item" style="color: var(--text-dim); cursor:default;">No subclasses match</div>`;
}

function setAuthError(message) {
  const el = document.getElementById("authErrorMsg");
  if (el) el.textContent = message || "";
}

const PRIMARY_ADMIN_EMAIL = "ludvigpoulsen08@gmail.com";
let additionalAdminEmails = [];
try {
  additionalAdminEmails = JSON.parse(localStorage.getItem("codex_admin_emails") || "[]");
  if (!Array.isArray(additionalAdminEmails)) additionalAdminEmails = [];
} catch (e) {
  additionalAdminEmails = [];
}

function isAdminSession(user = (auth?.currentUser || currentUser)) {
  if (!user || user.isAnonymous) return false;
  const email = (user.email || "").trim().toLowerCase();
  if (!email) return false;
  if (email === PRIMARY_ADMIN_EMAIL.toLowerCase()) return true;
  if (additionalAdminEmails.map((e) => (e || "").toLowerCase()).includes(email)) return true;
  return false;
}

function updateAuthUI(user) {
  const authBtn = document.getElementById("authModalBtn");
  const loggedOutView = document.getElementById("authLoggedOutView");
  const loggedInView = document.getElementById("authLoggedInView");
  const userText = document.getElementById("currentUserText");
  const topNavAdminBtn = document.getElementById("topNavAdminBtn");
  const adminBadgeInAccount = document.getElementById("adminBadgeInAccount");
  const openAdminFromAuthModalBtn = document.getElementById("openAdminFromAuthModalBtn");

  const isAdmin = isAdminSession(user);

  if (topNavAdminBtn) topNavAdminBtn.style.display = isAdmin ? "inline-flex" : "none";
  if (adminBadgeInAccount) adminBadgeInAccount.style.display = isAdmin ? "block" : "none";
  if (openAdminFromAuthModalBtn) openAdminFromAuthModalBtn.style.display = isAdmin ? "block" : "none";
  const partyQuickRow = document.getElementById("adminPartyModalQuickChatRow");
  if (partyQuickRow) partyQuickRow.style.display = isAdmin ? "flex" : "none";

  if (!isAdmin) {
    closeAdminModal();
    if (activeChatRoomOverride) {
      activeChatRoomOverride = null;
    }
  }

  if (typeof updatePartyStatusUI === "function") {
    updatePartyStatusUI();
  }
  if (typeof updateAdminChatBarUI === "function") {
    updateAdminChatBarUI();
  }

  if (user && !user.isAnonymous) {
    if (authBtn) authBtn.textContent = user.displayName || user.email.split("@")[0];
    if (loggedOutView) loggedOutView.style.display = "none";
    if (loggedInView) loggedInView.style.display = "block";
    if (userText) userText.textContent = user.email;
  } else {
    if (authBtn) authBtn.textContent = "Account";
    if (loggedOutView) loggedOutView.style.display = "block";
    if (loggedInView) loggedInView.style.display = "none";
    if (userText) userText.textContent = "";
  }
}

if (auth) {
  auth.onAuthStateChanged(async (user) => {
    currentUser = user;
    updateAuthUI(user);
    if (typeof sendSessionHeartbeat === "function") {
      sendSessionHeartbeat(true);
    }

    if (user && !user.isAnonymous && db) {
      try {
        const doc = await db.collection("users").doc(user.uid).get();
        if (doc.exists && doc.data()?.roster) {
          const localRoster = getRoster();
          const remoteRoster = doc.data().roster;
          const merged = { ...localRoster };
          let localIsNewer = false;

          Object.keys(remoteRoster).forEach((id) => {
            const localChar = localRoster[id];
            const remoteChar = remoteRoster[id];
            if (!localChar || (remoteChar.updatedAt || 0) >= (localChar.updatedAt || 0)) {
              merged[id] = remoteChar;
            } else {
              localIsNewer = true;
            }
          });

          Object.keys(localRoster).forEach((id) => {
            if (!remoteRoster[id]) localIsNewer = true;
          });

          localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(merged));
          if (localIsNewer) syncRosterToCloud(merged);
          loadSheet();
          showStatus("Cloud Synced");
        } else {
          const localRoster = getRoster();
          if (Object.keys(localRoster).length > 0) syncRosterToCloud(localRoster);
        }
      } catch (err) {
        console.error("Cloud sync load error:", err);
      }
    }
  });
}

/* ==========================================================================
   API FETCH CACHE & COMPENDIUM LOADERS
   ========================================================================== */

async function fetchAPI(url) {
  if (apiCache[url]) return apiCache[url];
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    apiCache[url] = data;
    return data;
  } catch (err) {
    console.warn("API fetch failed:", url, err);
    return null;
  }
}

async function loadAllSpells() {
  allSpellsCache = [...BUILTIN_SPELLS];
  try {
    const data = await fetchAPI("https://www.dnd5eapi.co/api/spells");
    if (data && Array.isArray(data.results)) {
      const existing = new Set(allSpellsCache.map((s) => s.name.toLowerCase()));
      data.results.forEach((s) => {
        if (!existing.has(s.name.toLowerCase())) {
          const lvl = SRD_SPELL_LEVELS[s.index] !== undefined ? SRD_SPELL_LEVELS[s.index] : 1;
          allSpellsCache.push({
            name: s.name,
            levelTag: lvl === 0 ? "Cantrip" : `Level ${lvl}`,
            type: lvl === 0 ? "Cantrip" : `Level ${lvl}`,
            url: s.url,
            index: s.index
          });
        }
      });
    }
  } catch (err) {
    console.warn("Spells API offline; using built-ins only.", err);
  }
  allSpellsCache.sort((a, b) => a.name.localeCompare(b.name));
}

function normalizeSpellLookupKey(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/^(melf's|leomund's|evard's|bigby's|tasha's|otiluke's|rary's|nystul's|drawmij's|mordenkainen's|tenser's)\s+/i, "")
    .replace(/[^a-z0-9]+/g, "");
}

function getSubclassExpandedSpellSet(className, subclassName, level = 20) {
  const set = new Set();
  if (typeof getSubclassSpellsUpToLevel !== "function") return set;
  getSubclassSpellsUpToLevel(className, subclassName, level).forEach((entry) => {
    set.add(normalizeSpellLookupKey(entry.spell));
  });
  return set;
}

function filterAndRenderSpells(query = "") {
  const container = document.getElementById("spellApiList");
  if (!container) return;

  const q = query.toLowerCase().trim();
  const activeClass = getPlainTextFieldValue(document.getElementById("charClass"));
  const activeSubclass = getPlainTextFieldValue(document.getElementById("charSubclass"));

  // Allow searching by a subclass name (e.g. "Gloom Stalker", "Eldritch Knight") in the Grimoire compendium.
  let matchedSubclassDef = null;
  if (q && typeof getSubclassDefinition === "function") {
    matchedSubclassDef = getSubclassDefinition("", q);
  }
  const matchedSubSpellSet = matchedSubclassDef
    ? getSubclassExpandedSpellSet(matchedSubclassDef.className, matchedSubclassDef.subclassName, 20)
    : new Set();
  const activeSubSpellSet = getSubclassExpandedSpellSet(activeClass, activeSubclass, 20);
  const activeSubDef = typeof getSubclassDefinition === "function" ? getSubclassDefinition(activeClass, activeSubclass) : null;

  const filtered = allSpellsCache.filter((s) => {
    if (!q) return true;
    const normName = normalizeSpellLookupKey(s.name);
    if (matchedSubSpellSet.size > 0 && matchedSubSpellSet.has(normName)) return true;
    if (matchedSubclassDef?.spellListClass && (s.classesTag || "").toLowerCase().includes(matchedSubclassDef.spellListClass.toLowerCase())) return true;
    if (activeClass && q === activeClass.toLowerCase() && activeSubSpellSet.has(normName)) return true;
    if (activeClass && q === activeClass.toLowerCase() && activeSubDef?.spellListClass && (s.classesTag || "").toLowerCase().includes(activeSubDef.spellListClass.toLowerCase())) return true;
    return s.name.toLowerCase().includes(q) ||
      (s.levelTag && s.levelTag.toLowerCase().includes(q)) ||
      (s.schoolTag && s.schoolTag.toLowerCase().includes(q)) ||
      (s.classesTag && s.classesTag.toLowerCase().includes(q));
  });

  if (filtered.length === 0) {
    container.innerHTML = `<p class="loading-text">No spells found matching "${escapeHtml(query)}".</p>`;
    return;
  }

  container.innerHTML = filtered.slice(0, 100).map((spell) => {
    const isCantrip = (spell.levelTag || "").toLowerCase().includes("cantrip");
    return `
      <div class="spell-option-item spell-pick-row" data-name="${escapeHtml(spell.name)}" data-url="${escapeHtml(spell.url || "")}">
        <div class="spell-option-details">
          <span class="spell-option-title">${escapeHtml(spell.name)}</span>
          <div class="spell-meta-tags">
            <span class="tag-pill ${isCantrip ? "tag-cantrip" : "tag-level"}">${escapeHtml(spell.levelTag || "Spell")}</span>
            ${spell.schoolTag ? `<span class="tag-pill ${getSchoolCssClass(spell.schoolTag)}">${escapeHtml(spell.schoolTag)}</span>` : ""}
            ${spell.classesTag ? `<span class="tag-pill ${getClassCssClass(spell.classesTag)}">${escapeHtml(spell.classesTag)}</span>` : ""}
          </div>
        </div>
        <button type="button" class="spell-add-badge">+ Add</button>
      </div>
    `;
  }).join("");
}

async function loadAllTraits() {
  const subclassTraits = typeof buildSubclassTraitEntries === "function" ? buildSubclassTraitEntries() : [];
  allTraitsCache = [...BUILTIN_TRAITS, ...subclassTraits];
  try {
    const data = await fetchAPI("https://www.dnd5eapi.co/api/features");
    if (data && Array.isArray(data.results)) {
      const existing = new Set(allTraitsCache.map((t) => t.name.toLowerCase()));
      data.results.forEach((f) => {
        if (!existing.has(f.name.toLowerCase())) {
          allTraitsCache.push({
            name: f.name,
            type: "Class Feature",
            url: f.url,
            index: f.index
          });
        }
      });
    }
  } catch (err) {
    console.warn("Features API offline; using built-ins only.", err);
  }
}

function filterAndRenderTraits(query = "") {
  const container = document.getElementById("traitApiList");
  if (!container) return;

  const q = query.toLowerCase().trim();
  const filtered = allTraitsCache.filter((t) => {
    return !q ||
      t.name.toLowerCase().includes(q) ||
      (t.type && t.type.toLowerCase().includes(q)) ||
      (t.subclass && t.subclass.toLowerCase().includes(q)) ||
      (t.classes && t.classes.some((c) => c.toLowerCase().includes(q))) ||
      (t.races && t.races.some((r) => r.toLowerCase().includes(q)));
  });

  if (filtered.length === 0) {
    container.innerHTML = `<p class="loading-text">No features or traits found matching "${escapeHtml(query)}".</p>`;
    return;
  }

  container.innerHTML = filtered.slice(0, 100).map((trait) => {
    const classTag = trait.classes ? trait.classes.join(", ") : (trait.races ? trait.races.join(", ") : "");
    return `
      <div class="spell-option-item trait-pick-row" data-name="${escapeHtml(trait.name)}" data-url="${escapeHtml(trait.url || "")}" data-type="${escapeHtml(trait.type || "Feature")}">
        <div class="spell-option-details">
          <span class="spell-option-title">${escapeHtml(trait.name)}</span>
          <div class="spell-meta-tags">
            <span class="tag-pill tag-cantrip">${escapeHtml(trait.type || "Feature")}</span>
            ${classTag ? `<span class="tag-pill ${getClassCssClass(classTag)}">${escapeHtml(classTag)}</span>` : ""}
          </div>
        </div>
        <button type="button" class="spell-add-badge">+ Add</button>
      </div>
    `;
  }).join("");
}

/* ==========================================================================
   QUICK SEARCH SYSTEM (CTRL+K / CMD+K)
   ========================================================================== */

let currentQuickSearchResults = [];
let quickSearchSelectedIndex = 0;

function pulseHighlightElement(el) {
  if (!el) return;
  // If target is inside a vital pod, card or row, prefer pulsing the whole container card
  const container = el.closest(
    ".vital-pod, .ac-card, .hp-card, .resource-card, .death-card, .attr-pod, .skill-row, .attack-entry, .trait-card, .spell-card, .inv-item-row, .companion-card, .handout-card, .currency-vault-card, .attunement-card, .encumbrance-card, .passive-senses-bar, .action-economy-strip, .exhaustion-meter, .defenses-summary-card"
  ) || el;

  container.classList.remove("quick-search-pulse-highlight");
  void container.offsetWidth; // Force CSS reflow
  container.classList.add("quick-search-pulse-highlight");
  setTimeout(() => {
    container.classList.remove("quick-search-pulse-highlight");
  }, 1200);
}

function updateQuickSearchSelectionHighlight() {
  const items = document.querySelectorAll("#commandPaletteResults .cmd-palette-item");
  items.forEach((item, idx) => {
    const isSelected = idx === quickSearchSelectedIndex;
    item.classList.toggle("selected", isSelected);
    if (isSelected) {
      item.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  });
}

function navigateToSearchedThing(item) {
  if (!item) return;

  closeModal("commandPaletteModal");

  // Standalone actions
  if (item.action === "set-theme") {
    applyTheme(item.targetTheme);
    showStatus(`Theme set to ${item.title.replace(/^Theme:\s*/, "")}`);
    return;
  }
  if (item.action === "open-party") {
    openPartyModal();
    return;
  }
  if (item.action === "open-admin") {
    openAdminModal();
    return;
  }
  if (item.action === "open-chat") {
    toggleFloatingPartyChat(true);
    const chat = document.getElementById("floatingPartyChat") || document.getElementById("floatingPartyChatContainer");
    if (chat) pulseHighlightElement(chat);
    return;
  }
  if (item.action === "export-json") {
    exportCharacterJson();
    return;
  }
  if (item.action === "open-discord") {
    openDiscordExportModal();
    return;
  }
  if (item.action === "open-cond-rules") {
    openConditionExplainer(item.conditionId || "blinded");
    return;
  }
  if (item.action === "dice-roller") {
    if (typeof toggleDiceRoller === "function") toggleDiceRoller(true);
    const diceBar = document.getElementById("diceStationBar") || document.getElementById("floatingDiceBtn");
    if (diceBar) {
      diceBar.scrollIntoView({ behavior: "smooth", block: "center" });
      pulseHighlightElement(diceBar);
    }
    return;
  }
  if (item.action === "open-spell-compendium") {
    openSpellModal();
    const sInput = document.getElementById("spellSearchInput");
    if (sInput) {
      sInput.value = item.spellName;
      filterAndRenderSpells(item.spellName);
      setTimeout(() => {
        const firstOpt = document.querySelector("#spellSearchResults .spell-browser-card, #spellSearchResults .spell-option-item");
        if (firstOpt) {
          firstOpt.scrollIntoView({ behavior: "smooth", block: "center" });
          pulseHighlightElement(firstOpt);
        }
      }, 180);
    }
    return;
  }
  if (item.action === "open-trait-browser") {
    openTraitModal();
    const tInput = document.getElementById("traitSearchInput");
    if (tInput && item.traitName) {
      tInput.value = item.traitName;
      filterAndRenderTraits(item.traitName);
      setTimeout(() => {
        const firstOpt = document.querySelector("#traitApiList .trait-pick-row");
        if (firstOpt) {
          firstOpt.scrollIntoView({ behavior: "smooth", block: "center" });
          pulseHighlightElement(firstOpt);
        }
      }, 180);
    }
    return;
  }

  // 1. Switch main tab if specified
  if (item.tab) {
    switchMainTab(item.tab);
  }

  // 2. Switch subtab if specified
  if (item.subtab) {
    document.querySelector(`.sub-tab[data-sub="${item.subtab}"]`)?.click();
  }

  // 3. Clear category/text filters in the active view so the item is guaranteed visible
  if (item.traitIndex !== undefined) {
    const tf = document.getElementById("filterTraitsInput");
    if (tf && tf.value) tf.value = "";
    activeTraitCategoryFilter = "all";
    document.querySelectorAll("#traitCategoryFilterBar .cat-pill").forEach((b) => b.classList.toggle("active", b.dataset.filter === "all"));
    if (myCharacterTraits[item.traitIndex]) {
      myCharacterTraits[item.traitIndex].isExpanded = true;
    }
    renderMyTraits();
  }

  if (item.spellIndex !== undefined) {
    const sf = document.getElementById("filterSpellbookInput");
    if (sf && sf.value) sf.value = "";
    activeSpellLevelFilter = "all";
    document.querySelectorAll("#spellLevelFilterBar .cat-pill").forEach((b) => b.classList.toggle("active", b.dataset.lvl === "all"));
    if (myCharacterSpells[item.spellIndex]) {
      myCharacterSpells[item.spellIndex].isExpanded = true;
    }
    renderMySpells();
  }

  if (item.handoutId) {
    activeHandoutFilter = "all";
    document.querySelectorAll(".handout-filter-chip").forEach((b) => b.classList.toggle("active", b.dataset.filter === "all"));
    renderHandoutsGrid();
  }

  // 4. In a small timeout to let tab transition & DOM render complete:
  setTimeout(() => {
    let targetEl = null;
    if (item.selector) {
      targetEl = document.querySelector(item.selector);
    }

    if (targetEl) {
      // Scroll smoothly into view
      targetEl.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });

      // Apply 1-second pulsing highlight
      pulseHighlightElement(targetEl);

      // Focus if it's an input or textarea
      const focusTarget = targetEl.matches("input, textarea, select")
        ? targetEl
        : targetEl.querySelector("input:not([type=hidden]), textarea");
      if (focusTarget) {
        try { focusTarget.focus({ preventScroll: true }); } catch (err) {}
      }

      // Execute associated action if requested
      if (item.action === "roll-skill") {
        targetEl.querySelector(".roll-btn")?.click();
      } else if (item.action === "roll-save") {
        targetEl.querySelector(`.roll-btn[data-type="save"]`)?.click();
      } else if (item.action === "roll-init") {
        document.getElementById("rollInitiativeOrb")?.click();
      } else if (item.action === "roll-death") {
        document.getElementById("rollDeathSaveBtn")?.click();
      } else if (item.action === "short-rest") {
        applyShortRest();
      } else if (item.action === "long-rest") {
        applyLongRest();
      } else if (item.action === "open-hp") {
        document.getElementById("openHpModalBtn")?.click();
      } else if (item.action === "reset-turn") {
        document.getElementById("resetTurnEconomyBtn")?.click();
      } else if (item.action === "focus-spell") {
        const concEl = document.getElementById("spellConcentration");
        if (concEl && item.spellName) {
          setFieldInputValue(concEl, item.spellName);
          updateConcentrationBanner();
          renderMySpells();
          saveSheet(false);
          showStatus(`Concentrating on ${item.spellName}`);
        }
      }
    }
  }, 120);
}

function openCommandPalette() {
  const modal = document.getElementById("commandPaletteModal");
  const input = document.getElementById("commandPaletteInput");
  if (!modal || !input) return;
  input.value = "";
  renderCommandPaletteResults("");
  modal.classList.add("open");
  setTimeout(() => input.focus(), 50);
}

function buildQuickSearchIndex(query = "") {
  const q = query.toLowerCase().trim();
  const items = [];

  // 1. MAIN NAVIGATION TABS
  if (isAdminSession()) {
    items.push({
      title: "Master Admin Control Panel",
      sub: "Restricted campaign rooms inspector, global broadcast & system health",
      tag: "Admin",
      action: "open-admin",
      keywords: "admin master panel rooms broadcast owner system"
    });
  }
  items.push(
    { title: "Combat & Core Tab", sub: "Vitals, Ability Scores, Skills & Weapon Attacks", tag: "Navigation", tab: "tab-stats", selector: "#tab-stats", keywords: "combat core vitals hp ac stats sheet" },
    { title: "Features & Traits Tab", sub: "Class Features, Feats & Racial Traits", tag: "Navigation", tab: "tab-traits", selector: "#tab-traits", keywords: "features traits abilities feats class" },
    { title: "Spells & Grimoire Tab", sub: "Prepared Spells, Cantrips, Spell Slots & DC", tag: "Navigation", tab: "tab-spells", selector: "#tab-spells", keywords: "spells grimoire cantrips slots magic casting" },
    { title: "Inventory & Vault Tab", sub: "Currency, Attunement, Items & Encumbrance", tag: "Navigation", tab: "tab-inventory", selector: "#tab-inventory", keywords: "inventory vault coins gold bag gear equipment weight" },
    { title: "Companions & Creatures Tab", sub: "Familiars, Mounts, Summons & Pets", tag: "Navigation", tab: "tab-companions", selector: "#tab-companions", keywords: "companions creatures familiars pets mounts summons" },
    { title: "Notes & Quests Tab", sub: "Campaign Log, Quests, NPCs & Handouts", tag: "Navigation", tab: "tab-journal", selector: "#tab-journal", keywords: "notes quests journal campaign handouts npcs" },
    { title: "Campaign Log (Session Chronicle)", sub: "Session notes and campaign narrative", tag: "Journal", tab: "tab-journal", subtab: "sub-notes", selector: "#campaignNotes", keywords: "campaign log session notes chronicle journal story recap" },
    { title: "Active & Completed Quests", sub: "Quest tracker, goals and rewards", tag: "Quests", tab: "tab-journal", subtab: "sub-quests", selector: "#activeQuestsNotes", keywords: "quests active completed tracker missions goals bounties" },
    { title: "Personality, Ideals, Bonds & Flaws", sub: "Roleplay traits and character backstory", tag: "Roleplay", tab: "tab-journal", subtab: "sub-personality", selector: "#traits", keywords: "personality ideals bonds flaws backstory roleplay character" },
    { title: "NPCs & Factions Directory", sub: "Dramatis personae and faction relations", tag: "NPCs", tab: "tab-journal", subtab: "sub-npcs", selector: "#npcList", keywords: "npcs factions people characters allies enemies dramatis personae" },
    { title: "Party Handouts, Letters & Clues", sub: "Letters, maps, contracts, coin and item handouts", tag: "Handouts", tab: "tab-journal", subtab: "sub-handouts", selector: "#handoutsGrid", keywords: "handouts letters clues maps coins items contracts" }
  );

  // 2. CHARACTER HEADER IDENTITY
  const cName = getPlainTextFieldValue(document.getElementById("charName"));
  const cClass = getPlainTextFieldValue(document.getElementById("charClass"));
  const cSub = getPlainTextFieldValue(document.getElementById("charSubclass"));
  const cRace = getPlainTextFieldValue(document.getElementById("charRace"));
  const cBg = getPlainTextFieldValue(document.getElementById("charBackground"));
  const cAlign = getPlainTextFieldValue(document.getElementById("charAlignment"));
  const cXp = document.getElementById("charExp")?.value || "";

  items.push(
    { title: `Character Name: ${cName || "Unnamed Hero"}`, sub: "Header character name", tag: "Identity", selector: "#charName", keywords: `character name hero ${cName}` },
    { title: `Class: ${cClass || "Class"}`, sub: cSub ? `Subclass: ${cSub}` : "Class progression", tag: "Identity", selector: "#charClass", keywords: `class fighter wizard rogue cleric paladin bard monk ranger sorcerer druid warlock barbarian ${cClass} ${cSub}` },
    { title: `Race / Ancestry: ${cRace || "Ancestry"}`, sub: "Character species or lineage", tag: "Identity", selector: "#charRace", keywords: `race ancestry species human elf dwarf dragonborn tiefling halfling gnome ${cRace}` },
    { title: `Background: ${cBg || "Background"}`, sub: "Character origin & background proficiencies", tag: "Identity", selector: "#charBackground", keywords: `background folk hero soldier noble criminal acolyte sage ${cBg}` },
    { title: `Alignment: ${cAlign || "Neutral"}`, sub: "Ethical and moral compass", tag: "Identity", selector: "#charAlignment", keywords: `alignment lawful good neutral chaotic evil ${cAlign}` },
    { title: `Experience Points: ${cXp || 0} XP`, sub: "Character XP progression", tag: "Identity", selector: "#charExp", keywords: `xp exp experience points level ${cXp}` },
    { title: "Character Portrait / Avatar", sub: "Custom token image or character art URL", tag: "Identity", selector: "#avatarFrame", keywords: "avatar portrait image art token picture photo" }
  );

  // 3. CORE COMBAT VITALS
  const curHpVal = document.getElementById("curHp")?.value || "0";
  const maxHpVal = document.getElementById("maxHp")?.value || "0";
  const tempHpVal = document.getElementById("tempHp")?.value || "0";
  const acVal = document.getElementById("ac")?.value || "10";
  const initVal = document.getElementById("initiativeDisplay")?.textContent || document.getElementById("initiative")?.value || "+0";
  const spdVal = document.getElementById("charSpeed")?.value ? `${document.getElementById("charSpeed").value} ft.` : "30 ft.";
  const profVal = document.getElementById("profBonusDisplay")?.textContent || "+2";
  const lvlVal = document.getElementById("charLevel")?.value || "1";
  const hdCurVal = document.getElementById("hitDiceCur")?.value || "1";
  const hdMaxVal = document.getElementById("hitDiceMax")?.value || "1";
  const classResLabel = getPlainTextFieldValue(document.getElementById("classResourceName")) || getPlainTextFieldValue(document.getElementById("classPtsLabel")) || "Class Resource";
  const classResCur = document.getElementById("classPtsCur")?.value || "0";
  const classResMax = document.getElementById("classPtsMax")?.value || "0";
  const defVal = getPlainTextFieldValue(document.getElementById("charResistances")) || getPlainTextFieldValue(document.getElementById("resistancesSummary"));

  items.push(
    { title: `Armor Class (AC: ${acVal})`, sub: "Base AC, shield & armor protection", tag: "Vitality", tab: "tab-stats", selector: "#ac", keywords: `ac armor class shield defense protection ${acVal}` },
    { title: `Hit Points (HP: ${curHpVal} / ${maxHpVal})`, sub: "Current and maximum vitality", tag: "Vitality", tab: "tab-stats", selector: "#curHp", keywords: `hp hit points health wound damage heal curhp maxhp vitality ${curHpVal}` },
    { title: `Temporary Hit Points (${tempHpVal} Temp HP)`, sub: "Damage buffer before taking real HP loss", tag: "Vitality", tab: "tab-stats", selector: "#tempHp", keywords: `temp hp temporary hit points shield buffer ${tempHpVal}` },
    { title: `Roll Initiative (${initVal})`, sub: "Combat turn order roll", tag: "Combat", tab: "tab-stats", selector: "#rollInitiativeOrb", action: "roll-init", keywords: `initiative init roll turn order speed reaction d20 ${initVal}` },
    { title: `Speed: ${spdVal}`, sub: "Base walking speed per round", tag: "Vitality", tab: "tab-stats", selector: "#charSpeed", keywords: `speed movement move fly swim climb feet ft ${spdVal}` },
    { title: `Proficiency Bonus (${profVal})`, sub: "Added to proficient skills, attacks & saves", tag: "Vitality", tab: "tab-stats", selector: "#profBonusDisplay", keywords: `proficiency bonus prof pb ${profVal}` },
    { title: `Character Level: ${lvlVal}`, sub: "Overall character level and tier", tag: "Vitality", tab: "tab-stats", selector: "#charLevel", keywords: `level progression tier lvl ${lvlVal}` },
    { title: `Hit Dice (${hdCurVal} / ${hdMaxVal})`, sub: "Short rest healing dice pool", tag: "Recovery", tab: "tab-stats", selector: "#hitDiceCur", keywords: `hit dice hd rest recovery healing ${hdCurVal}` },
    { title: "Roll Death Saving Throw", sub: "Life or death saving throw (3 saves / 3 fails)", tag: "Combat", tab: "tab-stats", selector: "#rollDeathSaveBtn", action: "roll-death", keywords: "death saves saving throws dying unconscious stabilize d20" },
    { title: `${classResLabel} (${classResCur} / ${classResMax})`, sub: "Ki, Sorcery Points, Superiority Dice, Rages", tag: "Resource", tab: "tab-stats", selector: "#classPtsCur", keywords: `class resource pool ki sorcery points rages superiority bardic ${classResLabel}` },
    { title: "Turn Action Economy", sub: "Action, Bonus Action, Reaction status indicators", tag: "Combat", tab: "tab-stats", selector: ".action-economy-strip", keywords: "action bonus action reaction turn economy economy strip" },
    { title: "Exhaustion Track", sub: "Track exhaustion levels 1 through 6", tag: "Vitality", tab: "tab-stats", selector: ".exhaustion-meter", keywords: "exhaustion levels tired fatigue debuff penalties" },
    { title: "Passive Senses (Perception, Investigation, Insight)", sub: "Passive awareness scores", tag: "Core", tab: "tab-stats", selector: ".passive-senses-bar", keywords: "passive senses perception investigation insight awareness" },
    { title: "Defenses & Resistances", sub: defVal || "Resistances, immunities, vulnerabilities", tag: "Vitality", tab: "tab-stats", selector: "#charResistances", keywords: `defenses resistances immunities vulnerabilities damage types ${defVal}` },
    { title: "Conditions & Status Effects", sub: "Track Blinded, Charmed, Poisoned, Prone, Stunned", tag: "Vitality", tab: "tab-stats", selector: "#conditionChips", keywords: "conditions status effects blinded charmed deafened poisoned prone stunned" }
  );

  // 4. ABILITY SCORES & SAVING THROWS
  const attrNames = {
    str: "Strength",
    dex: "Dexterity",
    con: "Constitution",
    int: "Intelligence",
    wis: "Wisdom",
    cha: "Charisma"
  };

  ["str", "dex", "con", "int", "wis", "cha"].forEach((attr) => {
    const scoreVal = document.getElementById(`attr_${attr}`)?.value || "10";
    const modVal = document.getElementById(`mod_${attr}`)?.textContent || "+0";
    const saveVal = document.getElementById(`save_val_${attr}`)?.textContent || "+0";
    const fullName = attrNames[attr] || attr.toUpperCase();

    // Ability Score Pod
    items.push({
      title: `${fullName} Score (${scoreVal} / ${modVal})`,
      sub: `${fullName} ability score & modifier`,
      tag: "Ability",
      tab: "tab-stats",
      selector: `.attr-${attr}`,
      keywords: `${attr} ${fullName} ability score modifier ${scoreVal} ${modVal}`
    });

    // Saving Throw
    items.push({
      title: `Roll ${fullName} Saving Throw (${saveVal})`,
      sub: `Saving throw with ${saveVal} modifier`,
      tag: "Saving Throw",
      tab: "tab-stats",
      selector: `.attr-${attr}`,
      action: "roll-save",
      attr: attr,
      keywords: `save saving throw ${attr} ${fullName} roll d20 ${saveVal}`
    });
  });

  // 5. 18 SKILLS
  document.querySelectorAll(".skill-row").forEach((row) => {
    const label = row.querySelector(".skill-label")?.textContent?.trim() || "Skill";
    const val = row.querySelector(".skill-val")?.textContent?.trim() || "+0";
    const attrTag = row.querySelector(".skill-attr")?.textContent?.trim() || "";
    items.push({
      title: `Roll ${label} Check (${val})`,
      sub: `${attrTag ? attrTag + " skill check • " : ""}Click to jump and roll`,
      tag: "Skill Check",
      tab: "tab-stats",
      selector: `#${row.id}`,
      action: "roll-skill",
      rowId: row.id,
      keywords: `${label} skill check ${attrTag} roll d20 proficiency ${val}`
    });
  });

  // 6. WEAPONS & ATTACK ARSENAL
  myCharacterWeapons.forEach((wpn, idx) => {
    const wName = stripRichHtmlToPlainText(wpn?.name);
    const wDmg = stripRichHtmlToPlainText(wpn?.dmg);
    const wNotes = stripRichHtmlToPlainText(wpn?.notes);
    const wType = stripRichHtmlToPlainText(wpn?.type);
    if (wpn && (wName || wpn.atk || wDmg)) {
      const dispName = wName || `Weapon #${idx + 1}`;
      const atkText = wpn.atk ? `Atk: ${wpn.atk}` : "";
      const dmgText = wDmg ? `Dmg: ${wDmg}` : "";
      const subParts = [atkText, dmgText, wNotes].filter(Boolean).join(" | ");
      items.push({
        title: `Weapon: ${dispName}`,
        sub: subParts || "Weapon attack entry",
        tag: "Weapon",
        tab: "tab-stats",
        selector: `.attack-entry[data-index="${idx}"]`,
        wpnIndex: idx,
        keywords: `weapon attack ${dispName} ${wDmg} ${wpn.atk || ""} ${wType} ${wNotes}`
      });
    }
  });

  items.push({
    title: "Add New Weapon / Attack",
    sub: "Create a new weapon card in your combat arsenal",
    tag: "Weapon",
    tab: "tab-stats",
    selector: "#addWeaponBtn",
    keywords: "add weapon attack arsenal create dagger sword bow"
  });

  // 7. CUSTOM TRACKERS
  myCustomResources.forEach((res, idx) => {
    const rName = stripRichHtmlToPlainText(res?.name);
    if (res && rName) {
      items.push({
        title: `Tracker: ${rName} (${res.cur ?? 0} / ${res.max ?? 0})`,
        sub: "Custom counter tracker",
        tag: "Tracker",
        tab: "tab-stats",
        selector: `.custom-res-card[data-index="${idx}"]`,
        resIndex: idx,
        keywords: `tracker counter resource charges pool ${rName}`
      });
    }
  });

  items.push({
    title: "Add Custom Resource Counter",
    sub: "Create a new counter for arrows, inspiration, or charges",
    tag: "Tracker",
    tab: "tab-stats",
    selector: "#addCustomResourceBtn",
    keywords: "add custom resource counter charges pool arrows luck"
  });

  // 8. FEATURES & TRAITS
  myCharacterTraits.forEach((tr, idx) => {
    const tName = stripRichHtmlToPlainText(tr?.name);
    const tType = stripRichHtmlToPlainText(tr?.type) || "Feature";
    const tDesc = stripRichHtmlToPlainText(tr?.desc);
    if (tr && (tName || tDesc)) {
      const dispName = tName || `Ability #${idx + 1}`;
      items.push({
        title: `Feature: ${dispName}`,
        sub: `${tType}${tDesc ? ` • ${tDesc.slice(0, 60)}...` : ""}`,
        tag: "Trait / Feature",
        tab: "tab-traits",
        selector: `.trait-card[data-index="${idx}"]`,
        traitIndex: idx,
        keywords: `trait feature ability feat passive ${dispName} ${tType} ${tDesc}`
      });
    }
  });

  items.push({
    title: "Add Feature / Trait (+ Compendium Browser)",
    sub: "Browse class features, feats and racial abilities",
    tag: "Trait / Feature",
    tab: "tab-traits",
    selector: "#addTraitBtn",
    keywords: "add feature trait ability feat compendium browser"
  });

  // 9. SPELLS & GRIMOIRE
  myCharacterSpells.forEach((sp, idx) => {
    const sName = stripRichHtmlToPlainText(sp?.name);
    if (sp && sName) {
      const typeTag = stripRichHtmlToPlainText(sp.type || sp.levelTag) || "Spell";
      const sCast = stripRichHtmlToPlainText(sp.casting_time);
      const sRange = stripRichHtmlToPlainText(sp.range);
      const sDur = stripRichHtmlToPlainText(sp.duration);
      const metaParts = [typeTag, sCast, sRange, sDur].filter(Boolean).join(" • ");
      items.push({
        title: `Spell: ${sName}`,
        sub: metaParts || "Grimoire Spell",
        tag: "Spell",
        tab: "tab-spells",
        selector: `.spell-card[data-index="${idx}"]`,
        spellIndex: idx,
        spellName: sName,
        keywords: `spell grimoire magic ${sName} ${typeTag} ${sCast} ${sRange} cast concentrate`
      });
    }
  });

  const spAbility = getPlainTextFieldValue(document.getElementById("spellAbility")) || "INT";
  const spDc = document.getElementById("spellDc")?.value || "13";
  const spAtk = document.getElementById("spellAtkBonus")?.value || "+5";
  const spConc = getPlainTextFieldValue(document.getElementById("spellConcentration")) || "None";

  items.push(
    { title: `Spell Save DC: ${spDc}`, sub: "Difficulty class for enemies resisting your spells", tag: "Magic", tab: "tab-spells", selector: "#spellDc", keywords: `spell save dc difficulty class magic dc ${spDc}` },
    { title: `Spell Attack Bonus (${spAtk})`, sub: "Bonus added to ranged/melee spell attack rolls", tag: "Magic", tab: "tab-spells", selector: "#spellAtkBonus", keywords: `spell attack bonus atk magic roll ${spAtk}` },
    { title: `Spellcasting Ability: ${spAbility}`, sub: "Primary spellcasting attribute", tag: "Magic", tab: "tab-spells", selector: "#spellAbility", keywords: `spellcasting ability int wis cha magic ${spAbility}` },
    { title: "Spell Slots Grid (Levels 1–9 & Pact Magic)", sub: "Track spell slots and pact magic", tag: "Magic", tab: "tab-spells", selector: "#slotsGridContainer", keywords: "spell slots grid level 1 2 3 4 5 6 7 8 9 pact magic slots" },
    { title: `Active Concentration: ${spConc}`, sub: "Currently maintained concentration spell", tag: "Magic", tab: "tab-spells", selector: "#spellConcentration", keywords: `active concentration spell focus maintaining ${spConc}` },
    { title: "Add Spell (+ Compendium Browser)", sub: "Search 5e spell compendium and add to grimoire", tag: "Magic", tab: "tab-spells", selector: "#addSpellBtn", keywords: "add spell browse compendium grimoire learn spell" }
  );

  // 10. INVENTORY & VAULT
  const cpVal = document.getElementById("coin_cp")?.value || "0";
  const spVal = document.getElementById("coin_sp")?.value || "0";
  const epVal = document.getElementById("coin_ep")?.value || "0";
  const gpVal = document.getElementById("coin_gp")?.value || "0";
  const ppVal = document.getElementById("coin_pp")?.value || "0";

  items.push(
    { title: `Treasury / Currency Vault (${gpVal} GP)`, sub: `Coins: ${cpVal} CP, ${spVal} SP, ${epVal} EP, ${gpVal} GP, ${ppVal} PP`, tag: "Treasury", tab: "tab-inventory", selector: ".currency-vault-card", keywords: `treasury currency coins gold gp silver sp copper cp electrum ep platinum pp money wealth ${gpVal}` },
    { title: "Magic Item Attunement Slots (3 Max)", sub: "Track attuned magic items", tag: "Inventory", tab: "tab-inventory", selector: ".attunement-card", keywords: "attunement slots magic items attuned" },
    { title: "Encumbrance & Carrying Capacity", sub: "Weight calculation vs carrying capacity", tag: "Inventory", tab: "tab-inventory", selector: ".encumbrance-card", keywords: "encumbrance weight capacity lbs heavy carry" },
    { title: "Additional Equipment & Gear", sub: "Free-form equipment notes and backpack gear", tag: "Inventory", tab: "tab-inventory", selector: "#inventory", keywords: "additional equipment gear inventory backpack items notes" },
    { title: "Other Proficiencies & Spoken Languages", sub: "Armor, weapons, tools and spoken languages", tag: "Proficiencies", tab: "tab-inventory", selector: "#otherProfs", keywords: "proficiencies languages armor weapons tools spoken otherprofs" }
  );

  myStructuredInventory.forEach((item, idx) => {
    const iName = stripRichHtmlToPlainText(item?.name);
    if (item && iName) {
      const qtyStr = item.qty !== undefined ? `Qty: ${item.qty}` : "";
      const wtStr = item.weight !== undefined ? `Weight: ${item.weight} lbs` : "";
      const eqStr = item.equipped ? "Equipped" : "";
      const subParts = [qtyStr, wtStr, eqStr].filter(Boolean).join(" • ");
      items.push({
        title: `Item: ${iName}`,
        sub: subParts || "Inventory item",
        tag: "Inventory",
        tab: "tab-inventory",
        selector: `.inv-item-row[data-index="${idx}"]`,
        invIndex: idx,
        keywords: `item inventory equipment gear ${iName} weight lbs`
      });
    }
  });

  items.push({
    title: "Add Tracked Inventory Item",
    sub: "Add item with weight and quantity to calculate encumbrance",
    tag: "Inventory",
    tab: "tab-inventory",
    selector: "#addInventoryItemBtn",
    keywords: "add item tracked inventory gear weight"
  });

  // 11. COMPANIONS & CREATURES
  myCompanions.forEach((comp, idx) => {
    const cName = stripRichHtmlToPlainText(comp?.name);
    if (comp && cName) {
      const cType = stripRichHtmlToPlainText(comp.type) || "Creature";
      const cSpeed = stripRichHtmlToPlainText(comp.speed) || "30 ft.";
      const cNotes = stripRichHtmlToPlainText(comp.notes);
      const stats = `AC ${comp.ac ?? 12} • HP ${comp.hp || "10/10"} • Speed ${cSpeed}`;
      items.push({
        title: `Companion: ${cName}`,
        sub: `${cType} • ${stats}`,
        tag: "Companion",
        tab: "tab-companions",
        selector: `.companion-card[data-index="${idx}"]`,
        companionIndex: idx,
        keywords: `companion creature pet mount familiar summon ${cName} ${cType} ${cNotes}`
      });
    }
  });

  items.push({
    title: "Add Companion / Creature (+ Statblock)",
    sub: "Create a statblock for a pet, familiar, mount or summon",
    tag: "Companion",
    tab: "tab-companions",
    selector: "#addCompanionBtn",
    keywords: "add companion creature pet mount familiar summon statblock"
  });

  // 12. NOTES, QUESTS, PERSONALITY & HANDOUTS
  const trRole = getPlainTextFieldValue(document.getElementById("traits"));
  const idRole = getPlainTextFieldValue(document.getElementById("ideals"));
  const bnRole = getPlainTextFieldValue(document.getElementById("bonds"));
  const flRole = getPlainTextFieldValue(document.getElementById("flaws"));
  const bkRole = getPlainTextFieldValue(document.getElementById("backstory"));

  items.push(
    { title: "Personality Traits", sub: trRole ? trRole.slice(0, 60) + "..." : "Roleplay mannerisms & quirks", tag: "Roleplay", tab: "tab-journal", subtab: "sub-personality", selector: "#traits", keywords: `personality traits mannerisms roleplay habits ${trRole}` },
    { title: "Character Ideals", sub: idRole ? idRole.slice(0, 60) + "..." : "Beliefs, morality and principles", tag: "Roleplay", tab: "tab-journal", subtab: "sub-personality", selector: "#ideals", keywords: `ideals beliefs morality principles values ${idRole}` },
    { title: "Character Bonds", sub: bnRole ? bnRole.slice(0, 60) + "..." : "Ties to people, places and events", tag: "Roleplay", tab: "tab-journal", subtab: "sub-personality", selector: "#bonds", keywords: `bonds connections family loyalty oath tie ${bnRole}` },
    { title: "Character Flaws", sub: flRole ? flRole.slice(0, 60) + "..." : "Weaknesses, vices and fears", tag: "Roleplay", tab: "tab-journal", subtab: "sub-personality", selector: "#flaws", keywords: `flaws weaknesses vices fears secrets ${flRole}` },
    { title: "Character Backstory", sub: bkRole ? bkRole.slice(0, 60) + "..." : "Origin story and past history", tag: "Roleplay", tab: "tab-journal", subtab: "sub-personality", selector: "#backstory", keywords: `backstory history origin lore childhood past ${bkRole}` },
    { title: "NPCs & Factions Journal", sub: "Notable contacts, rivals and factions in your chronicle", tag: "NPCs", tab: "tab-journal", subtab: "sub-npcs", selector: "#npcList", keywords: "npc faction character person entry contact rivals allies factions journal" },
    { title: "Create Handout (Item, Coins, Letter, Map, Clue)", sub: "Award loot, maps, letters, or clues to the party", tag: "Handout", tab: "tab-journal", subtab: "sub-handouts", selector: "#createHandoutBtn", keywords: "create handout award loot item coins letter map clue" }
  );

  const activeHandoutsRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
  if (activeHandoutsRoom) {
    partyRoomHandouts.forEach((h) => {
      if (h && (h.title || h.content) && canISeeHandout(h)) {
        const hTitle = h.title || "Untitled Handout";
        const hType = (h.type || "letter").toUpperCase();
        let extra = "";
        if (h.type === "item" && h.item) {
          extra = `Item: ${h.item.name}`;
        } else if (h.type === "coin" && h.coins) {
          extra = `Coins: ${h.coins.gp || 0} GP`;
        } else if (h.content) {
          extra = h.content.slice(0, 50) + "...";
        }
        items.push({
          title: `Handout: ${hTitle}`,
          sub: `${hType} • ${h.author ? `By ${h.author} • ` : ""}${extra}`,
          tag: "Handout",
          tab: "tab-journal",
          subtab: "sub-handouts",
          selector: `.handout-card[data-id="${h.id}"]`,
          handoutId: h.id,
          keywords: `handout loot letter clue map coins item ${hTitle} ${h.type || ""} ${h.content || ""}`
        });
      }
    });
  }

  // 13. UTILITIES, ACTIONS & REST
  items.push(
    { title: "Dice Roller Dock", sub: "Interactive 3D/dock dice roller (d4, d6, d8, d10, d12, d20, d100)", tag: "Dice", action: "dice-roller", keywords: "dice roller dice roll d20 d6 d8 d12 formula roll" },
    { title: "Take a Short Rest", sub: "Spend Hit Dice to recover hit points", tag: "Recovery", action: "short-rest", keywords: "short rest hit dice recovery heal" },
    { title: "Take a Long Rest", sub: "Full heal, reset spell slots, recover half hit dice", tag: "Recovery", action: "long-rest", keywords: "long rest full recovery spell slots reset hit dice" },
    { title: "HP Calculator (Damage / Healing)", sub: "Apply damage, healing, or temp HP calculation", tag: "Vitality", action: "open-hp", keywords: "hp calculator damage healing heal hurt wounds math" },
    { title: "Party Hub & DM Room", sub: "Connect with party members, sync HP, shared handouts", tag: "Party", action: "open-party", keywords: "party dm room multiplayer join campaign connect sync" },
    { title: "Party Chat Window", sub: "Open floating group chat for party communication", tag: "Chat", action: "open-chat", keywords: "party chat message messages floating group chat communication" },
    { title: "Export Character Sheet as JSON", sub: "Download backup JSON file of your character", tag: "Export", action: "export-json", keywords: "export json backup download save file" },
    { title: "Export Statblock (Discord, Avrae, Text)", sub: "Format statblock for Discord markdown, Avrae, or print", tag: "Export", action: "open-discord", keywords: "export statblock discord avrae text card format" },
    { title: "5e Conditions Explainer", sub: "Rules reference for all standard 5e condition effects", tag: "Rules", action: "open-cond-rules", keywords: "conditions rules reference blinded charmed deafened poisoned prone stunned" },
    { title: "Reset Turn Economy (New Turn)", sub: "Refresh Action, Bonus Action, Reaction for next round", tag: "Combat", action: "reset-turn", keywords: "reset turn economy round action bonus reaction new turn" }
  );

  // 14. VISUAL THEMES
  items.push(
    { title: "Theme: Ancient Parchment (Fantasy Grimoire)", sub: "Ornate fantasy parchment with rich aged tones", tag: "Theme", action: "set-theme", targetTheme: "theme-parchment", keywords: "theme parchment ancient fantasy grimoire style visual" },
    { title: "Theme: Linear Indigo (Studio)", sub: "Modern dark studio theme with indigo glow", tag: "Theme", action: "set-theme", targetTheme: "theme-nexus", keywords: "theme linear indigo studio nexus dark" },
    { title: "Theme: Linear Cyber Sapphire", sub: "Deep navy and sapphire blue neon glow", tag: "Theme", action: "set-theme", targetTheme: "theme-midnight", keywords: "theme cyber sapphire blue midnight neon" },
    { title: "Theme: Linear Mint Matrix", sub: "Cyberpunk emerald and matrix mint green", tag: "Theme", action: "set-theme", targetTheme: "theme-emerald", keywords: "theme mint matrix emerald green" },
    { title: "Theme: Linear Crimson Syndicate", sub: "Vampiric blood crimson and dark slate", tag: "Theme", action: "set-theme", targetTheme: "theme-crimson", keywords: "theme crimson syndicate red blood vampiric" },
    { title: "Theme: Linear Solar Forge", sub: "Molten gold and amber forge glow", tag: "Theme", action: "set-theme", targetTheme: "theme-amber", keywords: "theme solar forge amber gold molten" },
    { title: "Theme: Linear Nebula Ultraviolet", sub: "Deep purple and cosmic ultraviolet glow", tag: "Theme", action: "set-theme", targetTheme: "theme-violet", keywords: "theme nebula ultraviolet purple violet cosmic" },
    { title: "Theme: Linear Monolith (OLED Minimal)", sub: "True black OLED high-contrast dark theme", tag: "Theme", action: "set-theme", targetTheme: "theme-monolith", keywords: "theme monolith oled minimal true black" },
    { title: "Theme: Linear Sunset (Neon Dusk)", sub: "Synthwave sunset pink, magenta and neon orange", tag: "Theme", action: "set-theme", targetTheme: "theme-cyberpunk", keywords: "theme sunset neon dusk synthwave magenta pink cyberpunk" }
  );

  // 15. COMPENDIUM SPELLS (Matches for spells not already on character sheet)
  if (q.length >= 2 && Array.isArray(allSpellsCache) && allSpellsCache.length > 0) {
    const existingSpellNames = new Set(myCharacterSpells.map((s) => (s?.name || "").toLowerCase()));
    allSpellsCache.forEach((sp) => {
      if (sp && sp.name && !existingSpellNames.has(sp.name.toLowerCase())) {
        const sLower = sp.name.toLowerCase();
        if (sLower.includes(q) || (sp.type && sp.type.toLowerCase().includes(q))) {
          items.push({
            title: `Compendium Spell: ${sp.name}`,
            sub: `${sp.type || sp.levelTag || "5e Spell"} • Compendium (Click to browse & add)`,
            tag: "Compendium",
            action: "open-spell-compendium",
            spellName: sp.name,
            keywords: `compendium spell ${sp.name} ${sp.type || ""}`
          });
        }
      }
    });
  }

  // 16. COMPENDIUM FEATURES & TRAITS
  if (q.length >= 2 && Array.isArray(allTraitsCache) && allTraitsCache.length > 0) {
    const existingTraitNames = new Set(myCharacterTraits.map((t) => (t?.name || "").toLowerCase()));
    allTraitsCache.forEach((tr) => {
      if (tr && tr.name && !existingTraitNames.has(tr.name.toLowerCase())) {
        const tLower = tr.name.toLowerCase();
        if (tLower.includes(q)) {
          items.push({
            title: `Compendium Feature: ${tr.name}`,
            sub: `${tr.type || "5e Feature"} • Compendium (Click to browse & add)`,
            tag: "Compendium",
            action: "open-trait-browser",
            traitName: tr.name,
            keywords: `compendium feature trait ${tr.name} ${tr.type || ""}`
          });
        }
      }
    });
  }

  return items;
}

function renderCommandPaletteResults(query = "") {
  const container = document.getElementById("commandPaletteResults");
  if (!container) return;
  const q = query.toLowerCase().trim();

  const allItems = buildQuickSearchIndex(q);

  let filtered = [];

  if (!q) {
    // Curated starter list when search input is empty
    filtered = allItems.filter((item) => {
      return (
        item.tag === "Navigation" ||
        item.tag === "Dice" ||
        item.action === "roll-init" ||
        item.action === "roll-death" ||
        item.action === "short-rest" ||
        item.action === "long-rest" ||
        item.action === "open-party" ||
        item.action === "open-chat" ||
        item.action === "export-json" ||
        item.action === "open-discord"
      );
    });
  } else {
    const tokens = q.split(/\s+/).filter(Boolean);

    const scored = [];
    allItems.forEach((item) => {
      const titleLower = item.title.toLowerCase();
      const subLower = (item.sub || "").toLowerCase();
      const tagLower = (item.tag || "").toLowerCase();
      const kwLower = (item.keywords || "").toLowerCase();
      const combined = `${titleLower} ${subLower} ${tagLower} ${kwLower}`;

      const matchesAll = tokens.every((tok) => combined.includes(tok));
      if (!matchesAll) return;

      let score = 0;
      if (titleLower === q) score += 1000;
      else if (titleLower.startsWith(q)) score += 500;
      else if (titleLower.includes(q)) score += 200;

      tokens.forEach((tok) => {
        if (titleLower.includes(tok)) score += 80;
        if (subLower.includes(tok)) score += 30;
        if (tagLower.includes(tok)) score += 20;
        if (kwLower.includes(tok)) score += 15;
      });

      scored.push({ item, score });
    });

    scored.sort((a, b) => b.score - a.score);
    filtered = scored.map((s) => s.item);
  }

  currentQuickSearchResults = filtered.slice(0, 30);
  quickSearchSelectedIndex = 0;

  if (currentQuickSearchResults.length === 0) {
    container.innerHTML = `<p class="loading-text">No matching stats, spells, items, features, or notes found for "${escapeHtml(query)}".</p>`;
    return;
  }

  container.innerHTML = currentQuickSearchResults.map((item, idx) => `
    <div class="spell-option-item cmd-palette-item ${idx === 0 ? "selected" : ""}" data-idx="${idx}">
      <div class="spell-option-details">
        <span class="spell-option-title">${escapeHtml(item.title)}</span>
        ${item.sub ? `<span class="cmd-palette-sub">${escapeHtml(item.sub)}</span>` : ""}
      </div>
      <span class="tag-pill">${escapeHtml(item.tag)}</span>
    </div>
  `).join("");
}

/* ==========================================================================
   PARTY & DM DASHBOARD (WITH ROOM CREATOR LOCK & PLAYER PRIVACY)
   ========================================================================== */

function getCreatedRooms() {
  try {
    return JSON.parse(localStorage.getItem(CREATED_ROOMS_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function addCreatedRoom(code) {
  if (!code) return;
  const clean = code.trim().toUpperCase();
  const list = getCreatedRooms().filter((r) => r !== clean);
  list.unshift(clean);
  localStorage.setItem(CREATED_ROOMS_KEY, JSON.stringify(list));
}

function removeCreatedRoom(code) {
  if (!code) return;
  const clean = code.trim().toUpperCase();
  const list = getCreatedRooms().filter((r) => r !== clean);
  localStorage.setItem(CREATED_ROOMS_KEY, JSON.stringify(list));
}

function isLocalRoomCreator(code) {
  if (!code) return false;
  return getCreatedRooms().includes(code.trim().toUpperCase());
}

function getRecentRooms() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_ROOMS_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function addRecentRoom(code) {
  if (!code) return;
  const clean = code.trim().toUpperCase();
  let list = getRecentRooms().filter((r) => r !== clean);
  list.unshift(clean);
  if (list.length > 6) list = list.slice(0, 6);
  localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(list));
  renderRecentRoomsBar();
}

function removeRecentRoom(code) {
  if (!code) return;
  const clean = code.trim().toUpperCase();
  const list = getRecentRooms().filter((r) => r !== clean);
  localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(list));
  renderRecentRoomsBar();
}

function renderRecentRoomsBar() {
  const bar = document.getElementById("recentRoomsBar");
  const listEl = document.getElementById("recentRoomsList");
  if (!bar || !listEl) return;

  const rooms = getRecentRooms();
  if (rooms.length === 0) {
    bar.style.display = "none";
    return;
  }

  const current = (activeDMRoomCode || connectedCampaignRoom || "").trim().toUpperCase();
  bar.style.display = "flex";
  listEl.innerHTML = rooms.map((code) => {
    const isCurrent = (current && current === code);
    return `
      <button type="button" class="recent-room-chip ${isCurrent ? 'is-current' : ''}" data-room="${escapeHtml(code)}" title="Click to connect to ${escapeHtml(code)}">
        ${isCurrent ? '<span class="recent-chip-dot"></span>' : ''}${escapeHtml(code)}
      </button>
    `;
  }).join("");
}

function copyRoomInviteLink(roomCode) {
  const clean = (roomCode || connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
  if (!clean || clean === "NONE") return;
  const url = new URL(window.location.href);
  url.searchParams.set("room", clean);
  navigator.clipboard.writeText(url.toString()).then(() => {
    showStatus(`Invite Link Copied for ${clean}!`);
  });
}

function renderLivePartyDock(members) {
  const dock = document.getElementById("livePartyDock");
  const dockCode = document.getElementById("dockRoomCodeText");
  const roleBadge = document.getElementById("dockRoleBadge");
  const dockBody = document.getElementById("livePartyDockBody");
  const lastRollEl = document.getElementById("livePartyLastRollText");

  const activeRoom = connectedCampaignRoom || activeDMRoomCode;
  if (!dock) return;

  if (!activeRoom) {
    dock.style.display = "none";
    return;
  }

  const isCreatorDM = Boolean(activeDMRoomCode && activeDMRoomCode === activeRoom);

  dock.style.display = "flex";
  if (dockCode) dockCode.textContent = activeRoom;
  if (roleBadge) {
    roleBadge.textContent = isCreatorDM ? "DM / Creator" : "Player";
    roleBadge.classList.toggle("is-dm", isCreatorDM);
  }
  const dmHandoutBtn = document.getElementById("dockDmHandoutBtn");
  if (dmHandoutBtn) {
    dmHandoutBtn.style.display = isCreatorDM ? "inline-flex" : "none";
  }
  if (dockBody) dockBody.style.display = isPartyDockCollapsed ? "none" : "flex";

  // Filter out any DM entries so the Dungeon Master is NEVER rendered as a player member
  const playerMembers = (Array.isArray(members) ? members : []).filter((m) => {
    if (!m) return false;
    const mid = String(m.id || "");
    const mname = String(m.name || "");
    const mclass = String(m.charClass || "");
    if (mid === "dm_presence" || mid.startsWith("dm_")) return false;
    if (mname === "Dungeon Master" || mclass === "DM" || m.isDM) return false;
    return true;
  });

  if (playerMembers.length === 0) {
    if (dockBody) {
      dockBody.innerHTML = `<span style="font-size:0.78rem; color:var(--text-dim); font-style:italic;">Waiting for party members to join ${escapeHtml(activeRoom)}...</span>`;
    }
    if (lastRollEl) {
      lastRollEl.textContent = "No party rolls yet";
    }
    return;
  }

  let latestRoll = null;
  playerMembers.forEach((m) => {
    if (m.lastRoll && m.lastRoll.timestamp) {
      if (!latestRoll || m.lastRoll.timestamp > latestRoll.timestamp) {
        latestRoll = { ...m.lastRoll, charName: m.name || m.lastRoll.charName || "Adventurer" };
      }
    }
  });

  if (lastRollEl) {
    if (latestRoll) {
      lastRollEl.textContent = `${latestRoll.charName}: ${latestRoll.desc} = ${latestRoll.total}`;
    } else {
      lastRollEl.textContent = "No party rolls yet";
    }
  }

  // Strictly render ONLY Name, AC, HP, Conditions, and Concentration in the dock
  if (dockBody) {
    dockBody.innerHTML = playerMembers.map((m) => {
      const hp = m.hp || { cur: 10, max: 10, temp: 0 };
      const pct = Math.min(100, Math.max(0, Math.round((hp.cur / (hp.max || 1)) * 100)));
      const conds = (m.conditions || []).join(", ");
      const conc = (m.concentration || "").trim();
      const isDead = hp.cur <= 0;

      return `
        <div class="dock-member-pill ${isDead ? "unconscious" : ""} ${isCreatorDM ? "dm-clickable" : ""}"
             ${isCreatorDM ? `data-member-id="${escapeHtml(m.id || "")}"` : ""}
             title="${isCreatorDM ? "Click to inspect full character sheet (DM Only)" : "Party Member Vitals"}">
          <div class="dock-member-top">
            <span class="dock-member-name">${escapeHtml(m.name || "Unnamed")}</span>
            <span class="dock-member-ac">AC ${m.ac || 10}</span>
          </div>
          <div class="dock-member-hp-row">
            <span>HP: ${hp.cur}/${hp.max}${hp.temp > 0 ? ` (+${hp.temp})` : ""}</span>
            <span>${pct}%</span>
          </div>
          <div class="dm-health-track">
            <div class="dm-health-fill" style="width: ${pct}%;"></div>
          </div>
          ${conds ? `<span class="dock-member-conds">Cond: ${escapeHtml(conds)}</span>` : ""}
          ${conc ? `<span class="dock-member-conc">Conc: ${escapeHtml(conc)}</span>` : ""}
        </div>
      `;
    }).join("");
  }
}

function updatePartyStatusUI() {
  const statusBox = document.getElementById("partyStatusBox");
  const statusText = document.getElementById("partyStatusText");
  const roomInput = document.getElementById("campaignRoomInput");
  const joinBtn = document.getElementById("joinCampaignBtn");
  const copyPlayerCodeBtn = document.getElementById("copyPlayerRoomCodeBtn");
  const copyInviteBtn = document.getElementById("copyInviteLinkBtn");
  const leaveBtn = document.getElementById("leaveCampaignBtn");
  const playerSection = document.getElementById("playerPartySection");
  const headerDot = document.getElementById("headerPartyDot");
  const headerBtnText = document.getElementById("headerPartyBtnText");

  const dot = statusBox?.querySelector(".status-dot");

  renderRecentRoomsBar();

  if (connectedCampaignRoom) {
    if (dot) { dot.classList.remove("disconnected"); dot.classList.add("connected"); }
    if (headerDot) headerDot.classList.add("connected");
    if (headerBtnText) headerBtnText.textContent = `Party: ${connectedCampaignRoom}`;
    if (statusText) statusText.textContent = `Connected to room: ${connectedCampaignRoom}`;
    if (roomInput) roomInput.value = connectedCampaignRoom;
    if (joinBtn) joinBtn.style.display = "none";
    if (copyPlayerCodeBtn) copyPlayerCodeBtn.style.display = "inline-flex";
    if (copyInviteBtn) copyInviteBtn.style.display = "inline-flex";
    if (leaveBtn) leaveBtn.style.display = "inline-flex";
    if (playerSection) playerSection.style.display = "block";
    startPlayerPartyListener();
    if (typeof updatePartyMapSyncUI === "function") updatePartyMapSyncUI();
  } else {
    if (dot) {
      dot.classList.toggle("connected", !!activeDMRoomCode);
      dot.classList.toggle("disconnected", !activeDMRoomCode);
    }
    if (headerDot) headerDot.classList.toggle("connected", !!activeDMRoomCode);
    if (headerBtnText) headerBtnText.textContent = activeDMRoomCode ? `DM: ${activeDMRoomCode}` : "Party";
    if (statusText) statusText.textContent = activeDMRoomCode ? `Hosting as DM: ${activeDMRoomCode}` : "Not connected to any campaign room.";
    if (joinBtn) joinBtn.style.display = "inline-flex";
    if (copyPlayerCodeBtn) copyPlayerCodeBtn.style.display = "none";
    if (copyInviteBtn) copyInviteBtn.style.display = "none";
    if (leaveBtn) leaveBtn.style.display = "none";
    if (playerSection) playerSection.style.display = "none";
    if (playerPartyListUnsubscribe) {
      playerPartyListUnsubscribe();
      playerPartyListUnsubscribe = null;
    }
    if (playerRoomDocUnsubscribe) {
      playerRoomDocUnsubscribe();
      playerRoomDocUnsubscribe = null;
    }
    if (!activeDMRoomCode) renderLivePartyDock([]);
  }

  const dmCodeText = document.getElementById("dmActiveRoomCode");
  const dmInput = document.getElementById("dmRoomCodeInput");
  const copyBtn = document.getElementById("copyRoomCodeBtn");
  const copyDMInviteBtn = document.getElementById("copyDMInviteLinkBtn");
  const closeBtn = document.getElementById("closeCampaignBtn");
  const dmHandoutBtn = document.getElementById("dmQuickHandoutBtn");
  const dmActiveCard = document.getElementById("dmActiveSessionCard");
  const dmCreateCard = document.getElementById("dmCreateRoomCard");

  if (activeDMRoomCode) {
    if (dmActiveCard) dmActiveCard.style.display = "block";
    if (dmCreateCard) dmCreateCard.style.display = "none";
    if (dmCodeText) dmCodeText.textContent = activeDMRoomCode;
    if (copyBtn) copyBtn.style.display = "inline-flex";
    if (copyDMInviteBtn) copyDMInviteBtn.style.display = "inline-flex";
    if (closeBtn) closeBtn.style.display = "inline-flex";
    if (dmHandoutBtn) dmHandoutBtn.style.display = "inline-flex";
  } else {
    if (dmActiveCard) dmActiveCard.style.display = "none";
    if (dmCreateCard) dmCreateCard.style.display = "block";
    if (dmCodeText) dmCodeText.textContent = "NONE";
    if (copyBtn) copyBtn.style.display = "none";
    if (copyDMInviteBtn) copyDMInviteBtn.style.display = "none";
    if (closeBtn) closeBtn.style.display = "none";
    if (dmHandoutBtn) dmHandoutBtn.style.display = "none";
  }

  // Update Bottom-Left Party Chat Trigger Button Visibility
  const activeRoom = connectedCampaignRoom || activeDMRoomCode;
  const isMasterAdmin = isAdminSession();
  const effectiveChatRoom = activeChatRoomOverride || activeRoom;
  const bottomChatBtn = document.getElementById("bottomLeftPartyChatBtn");
  const bottomRoomBadge = document.getElementById("bottomChatRoomBadge");
  if (bottomChatBtn) {
    bottomChatBtn.style.display = (activeRoom || isMasterAdmin) ? "inline-flex" : "none";
    if (bottomRoomBadge && (activeRoom || isMasterAdmin)) {
      bottomRoomBadge.textContent = effectiveChatRoom || "ADMIN";
    }
  }
  if (!activeRoom && !isMasterAdmin && !activeChatRoomOverride) {
    const chatPanel = document.getElementById("floatingPartyChat");
    if (chatPanel) chatPanel.style.display = "none";
    isFloatingChatOpen = false;
  }
}

function handlePlayerKicked(reason = "The DM closed the room. You have been disconnected.") {
  if (!connectedCampaignRoom) return;
  const closedRoom = connectedCampaignRoom;
  connectedCampaignRoom = "";
  localStorage.removeItem(CAMPAIGN_ROOM_KEY);
  removeRecentRoom(closedRoom);

  if (playerPartyListUnsubscribe) {
    playerPartyListUnsubscribe();
    playerPartyListUnsubscribe = null;
  }
  if (playerRoomDocUnsubscribe) {
    playerRoomDocUnsubscribe();
    playerRoomDocUnsubscribe = null;
  }
  stopPartyChatListener();
  stopPartyHandoutsListener();
  cachedRoomMembers = [];
  renderLivePartyDock([]);
  updatePartyStatusUI();
  closeModal("dmInspectModal");
  showStatus(reason, 4200);
}

async function joinCampaignRoom(roomCode) {
  if (!db) {
    showStatus("Firebase database connection is unavailable.", 3800);
    return;
  }
  const cleanCode = roomCode.trim().toUpperCase();
  if (!cleanCode) return;

  await ensureAuthenticated();

  // Verify that the campaign room exists before attempting to join
  try {
    const roomSnap = await db.collection("campaigns").doc(cleanCode).get();
    if (!roomSnap.exists) {
      showStatus(`Campaign room "${cleanCode}" does not exist or has been closed by the DM.`, 4200);
      return;
    }

    // If this client is hosting this room as the DM, do not connect as a player
    if (activeDMRoomCode && activeDMRoomCode === cleanCode) {
      showStatus(`You are currently hosting room "${cleanCode}" as the Dungeon Master. Use the DM Live Dashboard to manage your party.`, 4200);
      updatePartyStatusUI();
      return;
    }

    // Purge any lingering legacy dm_presence document if present
    try {
      const dmDoc = await db.collection("campaigns").doc(cleanCode).collection("members").doc("dm_presence").get();
      if (dmDoc.exists) {
        dmDoc.ref.delete().catch(() => {});
      }
    } catch (e) {}
  } catch (err) {
    console.error("Could not check room existence before joining:", err);
    showStatus(`Could not connect to room "${cleanCode}": ${err.message || "Network error"}`, 4200);
    return;
  }

  connectedCampaignRoom = cleanCode;
  localStorage.setItem(CAMPAIGN_ROOM_KEY, connectedCampaignRoom);
  addRecentRoom(cleanCode);

  updatePartyStatusUI();

  const roster = getRoster();
  if (roster[activeCharId]) {
    await syncToLiveCampaign(roster[activeCharId]);
  } else {
    saveSheet(true);
  }
  showStatus(`Connected to Room ${cleanCode}!`);
}

async function leaveCampaignRoom() {
  const roomToLeave = connectedCampaignRoom;
  if (playerPartyListUnsubscribe) {
    playerPartyListUnsubscribe();
    playerPartyListUnsubscribe = null;
  }
  if (playerRoomDocUnsubscribe) {
    playerRoomDocUnsubscribe();
    playerRoomDocUnsubscribe = null;
  }
  stopPartyChatListener();
  stopPartyHandoutsListener();
  isJoinedViaAdminPanel = false;
  if (roomToLeave) {
    try { sessionStorage.removeItem("admin_joined_room_" + roomToLeave); } catch (e) {}
  }
  connectedCampaignRoom = "";
  linkedPartyMapRoomId = "";
  linkedPartyMapName = "";
  activeDmRollRequest = null;
  const reqBanner = document.getElementById("dmRollRequestBanner");
  if (reqBanner) reqBanner.hidden = true;
  const turnBanner = document.getElementById("partyTurnBanner");
  if (turnBanner) turnBanner.hidden = true;
  localStorage.removeItem(CAMPAIGN_ROOM_KEY);
  cachedRoomMembers = [];
  renderLivePartyDock([]);
  updatePartyStatusUI();
  if (typeof updatePartyMapSyncUI === "function") updatePartyMapSyncUI();

  if (db && roomToLeave && activeCharId) {
    try {
      await db.collection("campaigns").doc(roomToLeave).collection("members").doc(activeCharId).delete();
    } catch (e) {
      console.warn("Could not remove character doc:", e);
    }
  }
  showStatus("Left Campaign Room");
}

let lastPartyActiveCharId = null;
let playerHasRegisteredSelf = false;

function handleCampaignRoomDocUpdate(roomData) {
  if (!roomData) return;
  linkedPartyMapRoomId = roomData.linkedMapRoomId || "";
  linkedPartyMapName = roomData.linkedMapName || "";
  if (typeof updatePartyMapSyncUI === "function") updatePartyMapSyncUI();

  const turnBanner = document.getElementById("partyTurnBanner");
  if (turnBanner) {
    if (roomData.activeTurn && roomData.activeTurn.name) {
      turnBanner.textContent = `Turn: ${roomData.activeTurn.name}${roomData.activeTurn.val !== undefined ? ` (${roomData.activeTurn.val})` : ""}`;
      turnBanner.hidden = false;
    } else {
      turnBanner.hidden = true;
    }
  }

  const req = roomData.rollRequest;
  if (req && req.id && req.id !== window._lastHandledRollRequestId) {
    activeDmRollRequest = req;
    const reqBanner = document.getElementById("dmRollRequestBanner");
    if (reqBanner) {
      reqBanner.innerHTML = `
        <span class="dm-req-inline-text"><svg class="dm-req-bolt-svg" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg> <strong>DM Requests:</strong> ${escapeHtml(req.label)}${req.dc ? ` (DC ${escapeHtml(String(req.dc))})` : ""}</span>
        <div style="display:flex;gap:0.35rem;align-items:center;">
          <button type="button" class="btn btn-primary btn-xs" id="dmRollReqAcceptBtn">Roll Now</button>
          <button type="button" class="btn btn-ghost btn-xs" id="dmRollReqDismissBtn">Dismiss</button>
        </div>
      `;
      reqBanner.hidden = false;
    }
  }
}

function updatePartyMapSyncUI() {
  const openMapDockBtn = document.getElementById("dockOpenPartyMapBtn");
  const syncBanner = document.getElementById("mapPartySyncBanner");
  const room = activeDMRoomCode || connectedCampaignRoom;
  if (openMapDockBtn) {
    const showDockMap = Boolean(room && (activeDMRoomCode || linkedPartyMapRoomId));
    openMapDockBtn.style.display = showDockMap ? "inline-flex" : "none";
  }
  if (!syncBanner) return;
  if (!room) {
    syncBanner.hidden = true;
    return;
  }
  if (activeDMRoomCode) {
    const labelMap = linkedPartyMapRoomId ? `Linked: <strong>${escapeHtml(linkedPartyMapName || linkedPartyMapRoomId)}</strong> (${escapeHtml(linkedPartyMapRoomId)})` : "No map linked to party room yet.";
    syncBanner.innerHTML = `
      <span>DM Room <strong>${escapeHtml(activeDMRoomCode)}</strong> &bull; ${labelMap}</span>
      <button type="button" class="btn btn-gold-subtle btn-xs" id="mapLinkActiveBtn">${activeMapRoomId ? "Share Active Map to Party" : "Create & Share Party Map"}</button>
    `;
    syncBanner.hidden = false;
  } else if (linkedPartyMapRoomId) {
    syncBanner.innerHTML = `
      <span>DM Shared Tactical Map for <strong>${escapeHtml(connectedCampaignRoom)}</strong>: <strong>${escapeHtml(linkedPartyMapName || linkedPartyMapRoomId)}</strong></span>
      <button type="button" class="btn btn-primary btn-xs" id="mapJoinLinkedBtn">Join Party Map (${escapeHtml(linkedPartyMapRoomId)})</button>
    `;
    syncBanner.hidden = false;
  } else {
    syncBanner.hidden = true;
  }
}

async function linkMapToCampaignRoom(mapId, mapName) {
  if (!db || !activeDMRoomCode || !mapId) return;
  linkedPartyMapRoomId = mapId;
  linkedPartyMapName = mapName || mapId;
  updatePartyMapSyncUI();
  try {
    await ensureAuthenticated();
    await db.collection("campaigns").doc(activeDMRoomCode).set({
      linkedMapRoomId: mapId,
      linkedMapName: linkedPartyMapName,
      mapUpdatedAt: Date.now()
    }, { merge: true });
  } catch (e) {}
}

function syncInitiativeToMapAndRoom(total) {
  const charName = getPlainTextFieldValue(document.getElementById("charName")) || "Adventurer";
  if (activeMapState) {
    if (!Array.isArray(activeMapState.initiative)) activeMapState.initiative = [];
    const existing = activeMapState.initiative.find((it) => it.memberId === activeCharId || (it.name && it.name.toLowerCase() === charName.toLowerCase()));
    if (existing) {
      existing.val = total;
    } else {
      activeMapState.initiative.push({
        id: "init_" + (activeCharId || Date.now()),
        memberId: activeCharId,
        name: charName,
        val: total,
        color: mapPlayerColor || "#3b82f6",
        monogram: charName.slice(0, 2).toUpperCase()
      });
    }
    if (typeof renderMapInitiativeList === "function") renderMapInitiativeList();
    if (typeof triggerMapAutosave === "function") triggerMapAutosave();
  }
  if (db && connectedCampaignRoom && activeCharId && (!activeDMRoomCode || activeDMRoomCode !== connectedCampaignRoom)) {
    db.collection("campaigns").doc(connectedCampaignRoom).collection("members").doc(activeCharId)
      .set({ initiativeRoll: total, updatedAt: Date.now() }, { merge: true })
      .catch(() => {});
  }
}

function syncConnectedPartyTokensToMap() {
  if (!activeMapState) {
    const reg = typeof getSavedMapsRegistry === "function" ? getSavedMapsRegistry() : [];
    const targetId = activeMapRoomId || reg[0]?.id || ("MAP-" + (activeDMRoomCode || connectedCampaignRoom || "PARTY"));
    if (typeof saveSavedMapsRegistry === "function" && !reg.some((m) => m.id === targetId)) {
      reg.unshift({ id: targetId, name: "Party Battlemap", updatedAt: Date.now() });
      saveSavedMapsRegistry(reg);
    }
    openMapRoom(targetId);
  }
  if (!activeMapState) return;
  if (!Array.isArray(activeMapState.tokens)) activeMapState.tokens = [];
  const members = cachedRoomMembers || [];
  if (members.length === 0) {
    showStatus("No connected party members to sync.");
    return;
  }

  const world = typeof getMapWorldDimensions === "function" ? getMapWorldDimensions() : { cols: 26, rows: 18 };
  const baseX = Math.max(2, Math.round(world.cols / 2) - Math.floor(members.length / 2));
  const baseY = Math.max(2, Math.round(world.rows / 2));

  members.forEach((m, idx) => {
    const mName = stripRichHtmlToPlainText(m.name || "Hero");
    const mono = mName.split(/\s+/).map((w) => w[0] || "").join("").slice(0, 2).toUpperCase() || "PC";
    let tok = activeMapState.tokens.find((t) => t.memberId === m.id || (t.name && t.name.toLowerCase() === mName.toLowerCase()));
    if (tok) {
      tok.name = mName;
      tok.monogram = mono;
      if (m.avatar) tok.img = m.avatar;
      tok.conditions = Array.isArray(m.conditions) ? [...m.conditions] : [];
    } else {
      tok = {
        id: "tok_party_" + (m.id || idx),
        memberId: m.id,
        name: mName,
        monogram: mono,
        img: m.avatar || "",
        size: 1,
        layer: "character",
        color: "#3b82f6",
        rings: ["#3b82f6"],
        conditions: Array.isArray(m.conditions) ? [...m.conditions] : [],
        x: baseX + idx,
        y: baseY
      };
      activeMapState.tokens.push(tok);
    }
  });

  if (typeof triggerMapAutosave === "function") triggerMapAutosave();
  if (typeof resizeAndRenderOwlbearCanvas === "function") resizeAndRenderOwlbearCanvas();
  if (typeof updateMapActiveTokensList === "function") updateMapActiveTokensList();
  showStatus(`Synced ${members.length} party member token(s) to map!`);
}

function broadcastActiveTurnToParty(it) {
  if (!it) return;
  const turnBanner = document.getElementById("partyTurnBanner");
  if (turnBanner) {
    turnBanner.textContent = `Turn: ${it.name}${it.val !== undefined ? ` (${it.val})` : ""}`;
    turnBanner.hidden = false;
  }
  const activeRoom = activeDMRoomCode || connectedCampaignRoom;
  if (db && activeRoom) {
    db.collection("campaigns").doc(activeRoom).set({
      activeTurn: { name: it.name, val: it.val ?? 0, at: Date.now() }
    }, { merge: true }).catch(() => {});
    if (typeof sendPartyChatMessage === "function") {
      sendPartyChatMessage(`⚔️ Active Turn: **${it.name}** (Initiative ${it.val ?? 0})`, "chat").catch(() => {});
    }
  }
}

function executeDmRequestedRoll(req) {
  if (!req) return;
  window._lastHandledRollRequestId = req.id;
  const reqBanner = document.getElementById("dmRollRequestBanner");
  if (reqBanner) reqBanner.hidden = true;

  let res = null;
  if (req.reqKey === "initiative") {
    const bonus = parseInt(document.getElementById("initiativeDisplay")?.textContent, 10) || 0;
    applyConditionRollMode("check");
    res = performD20Roll(bonus, "Initiative");
    window._latestInitiativeRoll = res.total;
    syncInitiativeToMapAndRoom(res.total);
  } else if (req.reqKey?.startsWith("save:")) {
    const attr = req.reqKey.split(":")[1] || "wis";
    const bonus = parseInt(document.getElementById(`save_val_${attr}`)?.textContent, 10) || 0;
    const mode = applyConditionRollMode("save", attr);
    if (mode === "autoFail") {
      updateDiceBadgeDisplay("FAIL", `${req.label} Auto-Fail`);
      addDiceHistory(`${req.label} — AUTO-FAIL`, "FAIL");
      res = { total: 0, autoFail: true };
    } else {
      res = performD20Roll(bonus, req.label);
    }
  } else if (req.reqKey?.startsWith("skill:")) {
    const skillKey = req.reqKey.split(":")[1] || "perc";
    const row = document.getElementById(`row_${skillKey}`);
    const bonus = parseInt(row?.querySelector(".skill-val")?.textContent, 10) || 0;
    applyConditionRollMode("check");
    res = performD20Roll(bonus, req.label);
  }

  const dcNum = parseInt(req.dc, 10);
  const dcOutcome = !Number.isNaN(dcNum) && res
    ? (res.autoFail || res.total < dcNum ? ` (Fail vs DC ${dcNum})` : ` (Success vs DC ${dcNum}!)`)
    : "";
  const chatRoom = typeof getActiveChatRoomCode === "function" ? getActiveChatRoomCode() : "";
  if (chatRoom && res && typeof sendPartyChatMessage === "function") {
    sendPartyChatMessage(`🎲 ${req.label}: **${res.autoFail ? "AUTO-FAIL" : res.total}**${dcOutcome}`, "roll").catch(() => {});
  }
  showStatus(`${req.label}: ${res?.autoFail ? "AUTO-FAIL" : res?.total}${dcOutcome}`, 3800);
}

function startPlayerPartyListener() {
  if (!db || !connectedCampaignRoom) return;
  if (playerPartyListUnsubscribe) {
    playerPartyListUnsubscribe();
    playerPartyListUnsubscribe = null;
  }
  if (playerRoomDocUnsubscribe) {
    playerRoomDocUnsubscribe();
    playerRoomDocUnsubscribe = null;
  }

  const roomListeningTo = connectedCampaignRoom;
  playerHasRegisteredSelf = false;
  lastPartyActiveCharId = activeCharId;

  startPartyChatListener(roomListeningTo);
  startPartyHandoutsListener(roomListeningTo);

  const grid = document.getElementById("playerPartyGrid");
  const countEl = document.getElementById("playerMemberCount");

  // Real-time listener on the campaign room document itself:
  // If DM closes/deletes the room, trigger auto-kick; also syncs linked map, turn tracker, & roll requests
  playerRoomDocUnsubscribe = db.collection("campaigns").doc(roomListeningTo)
    .onSnapshot((docSnap) => {
      if (!docSnap.exists) {
        handlePlayerKicked(`Party room "${roomListeningTo}" was closed by the DM. You have been disconnected.`);
        return;
      }
      handleCampaignRoomDocUpdate(docSnap.data() || {});
    }, (err) => {
      console.warn("Room doc listener error:", err);
    });

  // Real-time listener on the members subcollection
  playerPartyListUnsubscribe = db.collection("campaigns").doc(roomListeningTo).collection("members")
    .onSnapshot((snapshot) => {
      // If character was switched locally, reset registration check
      if (lastPartyActiveCharId !== activeCharId) {
        lastPartyActiveCharId = activeCharId;
        playerHasRegisteredSelf = false;
      }

      const members = [];
      let foundSelf = false;

      snapshot.forEach((doc) => {
        const docId = String(doc.id || "");
        const data = doc.data() || {};
        const memberId = String(data.id || docId);
        const memberName = String(data.name || "");
        const memberClass = String(data.charClass || "");

        // Purge and ignore any DM presence records so DM is NEVER a player
        if (docId === "dm_presence" || docId.startsWith("dm_") || memberId === "dm_presence" || memberId.startsWith("dm_") || memberName === "Dungeon Master" || memberClass === "DM" || data.isDM) {
          try {
            doc.ref.delete().catch(() => {});
          } catch (e) {}
          return;
        }

        members.push(data);
        if (data.id === activeCharId) {
          foundSelf = true;
        }

        // Apply remote DM adjustments to our own character if any
        if (data.id === activeCharId && data.dmAdjustedAt && data.dmAdjustedAt > (window._lastAppliedDmAdjust || 0)) {
          window._lastAppliedDmAdjust = data.dmAdjustedAt;
          const curHpEl = document.getElementById("curHp");
          const tempHpEl = document.getElementById("tempHp");
          const inspToggle = document.getElementById("heroicInspirationToggle");
          const prevHp = curHpEl ? (parseInt(curHpEl.value, 10) || 0) : 0;
          let nextHp = prevHp;
          if (curHpEl && data.hp && typeof data.hp.cur === "number") {
            nextHp = data.hp.cur;
            curHpEl.value = nextHp;
          }
          if (tempHpEl && data.hp && typeof data.hp.temp === "number") {
            tempHpEl.value = data.hp.temp;
          }
          if (inspToggle && typeof data.heroicInspiration === "boolean") {
            inspToggle.checked = data.heroicInspiration;
          }
          const dmgTaken = typeof data.dmLastDamageTaken === "number" ? data.dmLastDamageTaken : Math.max(0, prevHp - nextHp);
          handleHpTransitionEffects(prevHp, nextHp, dmgTaken);
          updateHealthBars();
          saveSheet(true);
        }
      });

      if (foundSelf) {
        playerHasRegisteredSelf = true;
      } else if (playerHasRegisteredSelf && connectedCampaignRoom === roomListeningTo) {
        // Player was registered, but character doc is no longer in members collection
        handlePlayerKicked(`You were removed from party room "${roomListeningTo}" by the DM.`);
        return;
      }

      cachedRoomMembers = members;
      renderLivePartyDock(members);

      if (countEl) countEl.textContent = `${members.length} Active`;
      if (!grid) return;

      if (members.length === 0) {
        grid.innerHTML = `<p class="dm-empty-msg">No adventurers in this party yet.</p>`;
        return;
      }

      // Strictly display ONLY Name, Avatar, HP, AC, Conditions, and Concentration for players
      grid.innerHTML = members.map((m) => {
        const hp = m.hp || { cur: 10, max: 10, temp: 0 };
        const pct = Math.min(100, Math.max(0, Math.round((hp.cur / (hp.max || 1)) * 100)));
        const conds = (m.conditions || []).join(", ") || "None";
        const conc = (m.concentration || "").trim() || "None";
        const isDead = hp.cur <= 0;

        return `
          <div class="player-party-card ${isDead ? "unconscious" : ""}">
            <div class="dm-card-header">
              ${m.avatar ? `<img src="${m.avatar}" class="dm-player-avatar" alt="Avatar" />` : `<div class="dm-avatar-placeholder">&dagger;</div>`}
              <div class="dm-player-info">
                <span class="dm-player-name">${escapeHtml(m.name || "Unnamed")}</span>
              </div>
              <span class="dock-member-ac">AC ${m.ac || 10}</span>
            </div>
            <div class="dm-health-gauge">
              <div class="dm-health-labels">
                <span class="dm-hp-val">HP: ${hp.cur}/${hp.max} ${hp.temp > 0 ? `(+${hp.temp})` : ""}</span>
                <span>${pct}%</span>
              </div>
              <div class="dm-health-track">
                <div class="dm-health-fill" style="width: ${pct}%;"></div>
              </div>
            </div>
            <div style="font-size: 0.72rem; color: var(--text-muted);"><strong>Conditions:</strong> ${escapeHtml(conds)}</div>
            <div style="font-size: 0.72rem; color: var(--accent-purple);"><strong>Concentration:</strong> ${escapeHtml(conc)}</div>
          </div>
        `;
      }).join("");
    }, (err) => {
      console.warn("Party listener error:", err);
    });
}

let dmHeartbeatTimer = null;

async function createNewCampaignRoom() {
  if (!db) {
    showStatus("Firebase database connection is unavailable.", 3800);
    return;
  }
  await ensureAuthenticated();

  const dmInput = document.getElementById("dmRoomCodeInput");
  const rawCode = dmInput?.value?.trim() || "";
  let code = "";

  const createBtn = document.getElementById("createCampaignBtn");
  if (createBtn) createBtn.disabled = true;

  try {
    if (rawCode) {
      code = rawCode.toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      if (code.length < 3) {
        showStatus("Custom room code must be at least 3 characters long (letters, numbers, dashes).", 3800);
        return;
      }

      // Check if room code already exists in Firestore — multiple parties CANNOT use the same code!
      const existingDoc = await db.collection("campaigns").doc(code).get();
      if (existingDoc.exists) {
        showStatus(`Party code "${code}" is already in use by an active party. Multiple parties cannot use the same code.`, 4200);
        return;
      }
    } else {
      // Generate a unique random code that does not exist in Firestore
      let foundUnique = false;
      let attempts = 0;
      while (attempts < 20) {
        code = "REALM-" + Math.floor(1000 + Math.random() * 9000);
        try {
          const checkDoc = await db.collection("campaigns").doc(code).get();
          if (!checkDoc.exists) {
            foundUnique = true;
            break;
          }
        } catch (e) {
          foundUnique = true;
          break;
        }
        attempts++;
      }
      if (!foundUnique) {
        code = "REALM-" + Math.floor(10000 + Math.random() * 90000);
      }
    }

    // If client was previously connected as a player in any room, disconnect player side first
    if (connectedCampaignRoom) {
      await leaveCampaignRoom();
    }

    addCreatedRoom(code);

    // Save campaign room document with creator UID and optional creator email
    const basePayload = {
      creatorUid: auth?.currentUser?.uid || "local",
      createdAt: Date.now()
    };
    const creatorEmail = (auth?.currentUser && !auth.currentUser.isAnonymous && auth.currentUser.email) ? auth.currentUser.email.trim() : "";
    if (creatorEmail) {
      try {
        await db.collection("campaigns").doc(code).set({
          ...basePayload,
          creatorEmail: creatorEmail
        });
      } catch (e) {
        console.warn("Could not write creatorEmail directly to room doc, falling back to base payload:", e);
        await db.collection("campaigns").doc(code).set(basePayload);
      }
    } else {
      await db.collection("campaigns").doc(code).set(basePayload);
    }

    if (dmInput) dmInput.value = "";
    await startDMLiveListener(code, true);
    showStatus(`Created party room ${code}!`);
  } catch (err) {
    console.error("Could not create campaign room:", err);
    showStatus(`Could not create party room "${code}": ${err.message || "Database permission denied"}`, 4200);
  } finally {
    if (createBtn) createBtn.disabled = false;
  }
}

async function startDMLiveListener(roomCode, isNewlyCreated = false) {
  if (!db) {
    showStatus("Firebase database connection is unavailable.", 3800);
    return;
  }
  const cleanCode = roomCode.trim().toUpperCase();
  if (!cleanCode) return;

  await ensureAuthenticated();

  // Verify that this user is actually the creator of the room before granting DM access
  if (!isNewlyCreated) {
    let isAuthorized = isLocalRoomCreator(cleanCode);
    try {
      const roomDoc = await db.collection("campaigns").doc(cleanCode).get();
      if (!roomDoc.exists) {
        activeDMRoomCode = "";
        localStorage.removeItem(DM_ROOM_KEY);
        updatePartyStatusUI();
        return;
      }
      if (roomDoc.exists && roomDoc.data()?.creatorUid) {
        if (auth?.currentUser?.uid && roomDoc.data().creatorUid === auth.currentUser.uid) {
          isAuthorized = true;
          addCreatedRoom(cleanCode);
        }
      }
    } catch (e) {
      console.warn("Room creator check note:", e);
    }

    if (!isAuthorized) {
      activeDMRoomCode = "";
      localStorage.removeItem(DM_ROOM_KEY);
      updatePartyStatusUI();
      showStatus("Access Denied: Only the DM who created this room can open the DM Live Dashboard.", 4200);
      return;
    }
  }

  if (dmHeartbeatTimer) {
    clearInterval(dmHeartbeatTimer);
    dmHeartbeatTimer = null;
  }

  // Delete any legacy dm_presence document in members subcollection
  try {
    db.collection("campaigns").doc(cleanCode).collection("members").doc("dm_presence").delete().catch(() => {});
  } catch (e) {}

  if (dmListenerUnsubscribe) dmListenerUnsubscribe();

  activeDMRoomCode = cleanCode;
  localStorage.setItem(DM_ROOM_KEY, activeDMRoomCode);
  addRecentRoom(activeDMRoomCode);
  updatePartyStatusUI();
  startPartyChatListener(activeDMRoomCode);
  startPartyHandoutsListener(activeDMRoomCode);

  const grid = document.getElementById("dmPartyGrid");
  const countEl = document.getElementById("dmMemberCount");

  dmListenerUnsubscribe = db.collection("campaigns").doc(activeDMRoomCode).collection("members")
    .onSnapshot((snapshot) => {
      cachedRoomMembers = [];
      snapshot.forEach((doc) => {
        const docId = String(doc.id || "");
        const d = doc.data() || {};
        const memberId = String(d.id || docId);
        const memberName = String(d.name || "");
        const memberClass = String(d.charClass || "");

        // Purge and ignore any DM presence records
        if (docId === "dm_presence" || docId.startsWith("dm_") || memberId === "dm_presence" || memberId.startsWith("dm_") || memberName === "Dungeon Master" || memberClass === "DM" || d.isDM) {
          try {
            doc.ref.delete().catch(() => {});
          } catch (e) {}
          return;
        }
        cachedRoomMembers.push(d);
      });
      if (countEl) countEl.textContent = `${cachedRoomMembers.length} Active`;
      const reqBar = document.getElementById("dmRequestRollBar");
      if (reqBar) reqBar.style.display = "flex";
      updatePartyMapSyncUI();

      renderLivePartyDock(cachedRoomMembers);

      if (!grid) return;
      if (cachedRoomMembers.length === 0) {
        grid.innerHTML = `
          <div class="dm-empty-state-box">
            <div class="dm-empty-halo" aria-hidden="true">
              <svg class="dm-empty-halo-svg" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 20 7 20 17 12 22 4 17 4 7"></polygon><polygon points="12 7 17 16 7 16"></polygon><path d="M12 2v5"></path></svg>
            </div>
            <h4 class="dm-empty-headline">Your Realm is Ready</h4>
            <p class="dm-empty-instruction">Share your Room Code <strong>${escapeHtml(activeDMRoomCode)}</strong> or send the invite link. As soon as your players connect, their live HP, AC, conditions, and vitals will appear here.</p>
            <div class="dm-empty-cta-row">
              <button type="button" class="btn btn-primary btn-sm dm-empty-copy-code-btn" data-room="${escapeHtml(activeDMRoomCode)}">
                Copy Room Code
              </button>
              <button type="button" class="btn btn-dark-glass btn-sm dm-empty-copy-link-btn" data-room="${escapeHtml(activeDMRoomCode)}">
                Copy 1-Click Invite Link
              </button>
            </div>
          </div>
        `;
        return;
      }

      grid.innerHTML = cachedRoomMembers.map((m) => {
        const hp = m.hp || { cur: 10, max: 10, temp: 0 };
        const pct = Math.min(100, Math.max(0, Math.round((hp.cur / (hp.max || 1)) * 100)));
        const isDead = hp.cur <= 0;

        return `
          <div class="dm-player-card ${isDead ? "unconscious" : ""}" data-member-id="${escapeHtml(m.id)}">
            <div class="dm-card-header">
              ${m.avatar ? `<img src="${m.avatar}" class="dm-player-avatar" alt="Avatar" />` : `<div class="dm-avatar-placeholder">&dagger;</div>`}
              <div class="dm-player-info">
                <span class="dm-player-name">${escapeHtml(m.name || "Unnamed")} ${m.heroicInspiration ? `<svg class="dm-inspiration-mark" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.6-5.9-3.1-5.9 3.1 1.2-6.6L2.5 9.4l6.6-.9Z"></path></svg>` : ""}</span>
                <span class="dm-player-sub">${escapeHtml(m.charRace || "")} ${escapeHtml(m.charClass || "")} (Lvl ${m.level || 1})</span>
              </div>
            </div>
            <div class="dm-health-gauge">
              <div class="dm-health-labels">
                <span class="dm-hp-val">HP: ${hp.cur} / ${hp.max}</span>
                ${hp.temp > 0 ? `<span class="dm-temp-val">+${hp.temp} Temp</span>` : ""}
              </div>
              <div class="dm-health-track">
                <div class="dm-health-fill" style="width: ${pct}%;"></div>
              </div>
            </div>
            <div class="dm-stats-strip">
              <span class="dm-stat-item">AC: <strong>${m.ac || 10}</strong></span>
              <span class="dm-stat-item">PP: <strong>${m.passivePerception || 10}</strong></span>
              <span class="dm-stat-item">PI: <strong>${m.passiveInsight || 10}</strong></span>
              <span class="dm-stat-item">Spd: <strong>${m.speed || 30}ft</strong></span>
            </div>
            <div class="dm-conditions-list">
              ${(m.conditions || []).map((c) => `<span class="dm-cond-badge">${escapeHtml(c)}</span>`).join("")}
              ${m.concentration ? `<span class="dm-cond-badge conc-badge">Conc: ${escapeHtml(m.concentration)}</span>` : ""}
            </div>
            <div class="dm-quick-actions">
              <button type="button" class="dm-quick-btn dmg" data-dm-act="hp" data-delta="-5" data-member-id="${escapeHtml(m.id)}" title="Deal 5 Damage">-5 HP</button>
              <button type="button" class="dm-quick-btn dmg" data-dm-act="hp" data-delta="-1" data-member-id="${escapeHtml(m.id)}" title="Deal 1 Damage">-1</button>
              <button type="button" class="dm-quick-btn heal" data-dm-act="hp" data-delta="1" data-member-id="${escapeHtml(m.id)}" title="Heal 1 HP">+1</button>
              <button type="button" class="dm-quick-btn heal" data-dm-act="hp" data-delta="5" data-member-id="${escapeHtml(m.id)}" title="Heal 5 HP">+5 HP</button>
              <button type="button" class="dm-quick-btn insp" data-dm-act="inspire" data-member-id="${escapeHtml(m.id)}" title="Toggle Heroic Inspiration">Inspire</button>
            </div>
          </div>
        `;
      }).join("");
    }, (err) => {
      console.warn("DM listener error:", err);
    });

  showStatus(`DM Session Active: ${activeDMRoomCode}`);
}

async function dmQuickAdjustPlayer(memberId, actionType, delta = 0) {
  if (!activeDMRoomCode || !db || !memberId) return;
  const member = cachedRoomMembers.find((m) => m.id === memberId);
  if (!member) return;

  try {
    await ensureAuthenticated();
    if (actionType === "hp") {
      const cur = member.hp?.cur ?? 10;
      const max = member.hp?.max ?? 10;
      let temp = member.hp?.temp ?? 0;
      let nextCur = cur;
      let hpLoss = 0;

      if (delta < 0) {
        const dmg = Math.abs(delta);
        const absorbed = Math.min(temp, dmg);
        temp -= absorbed;
        const overflow = dmg - absorbed;
        hpLoss = Math.min(cur, overflow);
        nextCur = Math.max(0, cur - overflow);
      } else {
        nextCur = Math.min(max, cur + delta);
      }

      await db.collection("campaigns").doc(activeDMRoomCode).collection("members").doc(memberId).set({
        hp: { cur: nextCur, max, temp },
        dmLastDamageTaken: hpLoss,
        dmAdjustedAt: Date.now()
      }, { merge: true });
      showStatus(`${member.name}: HP ${nextCur}/${max}${temp > 0 ? ` (+${temp} temp)` : ""}`);
    } else if (actionType === "inspire") {
      const nextInsp = !member.heroicInspiration;
      await db.collection("campaigns").doc(activeDMRoomCode).collection("members").doc(memberId).set({
        heroicInspiration: nextInsp,
        dmAdjustedAt: Date.now()
      }, { merge: true });
      showStatus(`${member.name}: ${nextInsp ? "Granted Inspiration!" : "Inspiration Removed"}`);
    }
  } catch (err) {
    console.error("DM quick adjust failed:", err);
  }
}

async function closeDMCampaignRoom() {
  const roomToClose = activeDMRoomCode;
  if (!roomToClose) return;

  const ok = await openConfirmModalAsync({
    title: "Close Campaign Room",
    message: `Are you sure you want to close room "${roomToClose}"? All connected players will be automatically kicked.`,
    confirmLabel: "Close Room"
  });
  if (!ok) return;

  showStatus(`Closing room ${roomToClose}...`);

  try {
    await ensureAuthenticated();

    // 1. Delete all member documents so real-time listeners for all connected players fire immediately
    const membersSnap = await db.collection("campaigns").doc(roomToClose).collection("members").get();
    if (!membersSnap.empty) {
      const deletePromises = membersSnap.docs.map((doc) => doc.ref.delete().catch((e) => console.warn("Member delete err:", e)));
      await Promise.all(deletePromises);
    }

    // 2. Delete the campaign room document itself
    await db.collection("campaigns").doc(roomToClose).delete().catch((e) => console.warn("Campaign doc delete err:", e));
  } catch (err) {
    console.error("Error closing campaign room in Firestore:", err);
  }

  // 3. Clear DM heartbeat timer and detach DM listener
  if (dmHeartbeatTimer) {
    clearInterval(dmHeartbeatTimer);
    dmHeartbeatTimer = null;
  }
  if (db && roomToClose) {
    try {
      db.collection("campaigns").doc(roomToClose).collection("members").doc("dm_presence").delete().catch(() => {});
    } catch (e) {}
  }
  if (dmListenerUnsubscribe) {
    dmListenerUnsubscribe();
    dmListenerUnsubscribe = null;
  }
  activeDMRoomCode = "";
  localStorage.removeItem(DM_ROOM_KEY);
  removeCreatedRoom(roomToClose);
  removeRecentRoom(roomToClose);

  // 4. If DM client was also joined as a player to this same room, disconnect player side too
  if (connectedCampaignRoom === roomToClose) {
    if (playerPartyListUnsubscribe) {
      playerPartyListUnsubscribe();
      playerPartyListUnsubscribe = null;
    }
    if (playerRoomDocUnsubscribe) {
      playerRoomDocUnsubscribe();
      playerRoomDocUnsubscribe = null;
    }
    connectedCampaignRoom = "";
    localStorage.removeItem(CAMPAIGN_ROOM_KEY);
  }

  cachedRoomMembers = [];
  stopPartyChatListener();
  stopPartyHandoutsListener();
  renderLivePartyDock([]);
  updatePartyStatusUI();

  const grid = document.getElementById("dmPartyGrid");
  if (grid) {
    grid.innerHTML = `
      <div class="dm-empty-state-box">
        <div class="dm-empty-halo" aria-hidden="true">
          <svg class="dm-empty-halo-svg" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 15 8l6 1-4.5 4.2L17.8 20 12 16.8 6.2 20l1.3-6.8L3 9l6-1Z"></path></svg>
        </div>
        <h4 class="dm-empty-headline">No Active DM Session</h4>
        <p class="dm-empty-instruction">Host a campaign realm above to monitor your players live and inspect their full character sheets.</p>
      </div>
    `;
  }
  showStatus(`DM Room ${roomToClose} closed. All players have been kicked.`);
}

window.addEventListener("beforeunload", () => {
  if (db && activeDMRoomCode) {
    try {
      db.collection("campaigns").doc(activeDMRoomCode).collection("members").doc("dm_presence").delete().catch(() => {});
    } catch (e) {}
  }
});

function openInspectModal(memberId) {
  if (!activeDMRoomCode) return;

  const member = cachedRoomMembers.find((m) => m.id === memberId);
  if (!member) return;
  currentInspectedMemberId = memberId;

  const content = document.getElementById("dmInspectContent");
  const title = document.getElementById("inspectCharTitle");
  if (title) title.textContent = `DM Inspection: ${member.name || "Adventurer"}`;

  const attrs = member.attributes || {};
  const hp = member.hp || { cur: 10, max: 10, temp: 0 };

  if (content) {
    content.innerHTML = `
      <div class="inspect-char-banner">
        ${member.avatar ? `<div class="inspect-avatar-wrap"><img src="${member.avatar}" class="inspect-avatar-img" alt="Avatar" /></div>` : ""}
        <div class="inspect-char-info">
          <span class="inspect-char-name">${escapeHtml(member.name || "Unnamed")}</span>
          <span class="inspect-char-meta-line">${escapeHtml(member.charRace || "")} ${escapeHtml(member.charSubclass || "")} ${escapeHtml(member.charClass || "")} &bull; Level ${member.level || 1} &bull; ${escapeHtml(member.charAlignment || "")}</span>
        </div>
      </div>

      <div class="inspect-vitals-ribbon">
        <div class="inspect-stat-card"><span class="inspect-stat-card-label">Hit Points</span><span class="inspect-stat-card-val">${hp.cur}/${hp.max} ${hp.temp > 0 ? `(+${hp.temp})` : ""}</span></div>
        <div class="inspect-stat-card"><span class="inspect-stat-card-label">Armor Class</span><span class="inspect-stat-card-val">${member.ac || 10}</span></div>
        <div class="inspect-stat-card"><span class="inspect-stat-card-label">Passive Perc</span><span class="inspect-stat-card-val">${member.passivePerception || 10}</span></div>
        <div class="inspect-stat-card"><span class="inspect-stat-card-label">Passive Ins</span><span class="inspect-stat-card-val">${member.passiveInsight || 10}</span></div>
        <div class="inspect-stat-card"><span class="inspect-stat-card-label">Speed</span><span class="inspect-stat-card-val">${member.speed || 30} ft</span></div>
      </div>

      <div class="inspect-section">
        <h4 class="inspect-section-title">Ability Scores &amp; Saves</h4>
        <div class="inspect-ability-grid">
          ${["str", "dex", "con", "int", "wis", "cha"].map((s) => {
            const a = attrs[s] || { score: 10, mod: 0, save: 0, isSaveProf: false };
            return `
              <div class="inspect-ability-cell">
                <span class="inspect-attr-tag">${s.toUpperCase()}</span>
                <span class="inspect-attr-mod">${formatSigned(a.mod)}</span>
                <span class="inspect-attr-score">(${a.score})</span>
                <span class="inspect-attr-save">Save: ${formatSigned(a.save)}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>

      <div class="inspect-section">
        <h4 class="inspect-section-title">Weapons &amp; Attacks</h4>
        <div class="inspect-weapons-list">
          ${(member.weapons || []).filter((w) => w.name).map((w) => `
            <div class="inspect-weapon-row">
              <span class="inspect-wpn-name">${escapeHtml(w.name)}</span>
              <span class="inspect-wpn-type">${escapeHtml(w.atk || "-")}</span>
              <span class="inspect-wpn-dmg">${escapeHtml(w.dmg || "-")}</span>
              <span class="inspect-wpn-notes">${escapeHtml(w.notes || "")}</span>
            </div>
          `).join("") || '<p class="loading-text">No weapons logged.</p>'}
        </div>
      </div>

      <div class="inspect-section">
        <h4 class="inspect-section-title">Abilities &amp; Traits</h4>
        <div class="inspect-grid-blocks">
          ${(member.traits || []).map((t) => `
            <div class="inspect-mini-card">
              <span class="inspect-mini-title">${escapeHtml(stripRichHtmlToPlainText(t.name))}</span>
              <span class="inspect-mini-tag">${escapeHtml(stripRichHtmlToPlainText(t.type || "Feature"))}</span>
              <p class="inspect-mini-desc">${escapeHtml(stripRichHtmlToPlainText(t.desc || ""))}</p>
            </div>
          `).join("") || '<p class="loading-text">No features listed.</p>'}
        </div>
      </div>

      <div class="inspect-section">
        <h4 class="inspect-section-title">Spell Slots &amp; Known Spells</h4>
        <div class="inspect-slots-grid">
          ${Object.entries(member.spellSlots || {}).filter(([, s]) => s && s.max > 0).map(([lvl, s]) => `
            <span class="inspect-slot-chip">L${escapeHtml(lvl)}: ${s.cur}/${s.max}</span>
          `).join("") || '<span class="loading-text">No spell slots</span>'}
        </div>
        <div class="inspect-grid-blocks">
          ${(member.spells || []).map((sp) => `
            <div class="inspect-mini-card">
              <span class="inspect-mini-title">${escapeHtml(stripRichHtmlToPlainText(sp.name))}</span>
              <span class="inspect-mini-tag">${escapeHtml(stripRichHtmlToPlainText(sp.type || "Spell"))}${sp.prepared ? " • Prepared" : ""}</span>
            </div>
          `).join("") || '<p class="loading-text">No spells known.</p>'}
        </div>
      </div>

      <div class="inspect-section">
        <h4 class="inspect-section-title">Equipment &amp; Attunement</h4>
        ${(member.attunedItems || []).length > 0 ? `<div class="inspect-slots-grid" style="margin-bottom:0.45rem;">${member.attunedItems.map((it) => `<span class="inspect-slot-chip"><svg class="inspect-attuned-svg" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 19 9 12 22 5 9"></polygon><line x1="5" y1="9" x2="19" y2="9"></line></svg> ${escapeHtml(it)}</span>`).join("")}</div>` : ""}
        <div class="inspect-weapons-list">
          ${(member.structuredInventory || []).filter((i) => i && stripRichHtmlToPlainText(i.name)).map((i) => `
            <div class="inspect-weapon-row">
              <span class="inspect-wpn-name">${escapeHtml(stripRichHtmlToPlainText(i.name))}</span>
              <span class="inspect-wpn-type">×${i.qty ?? 1}</span>
              <span class="inspect-wpn-dmg">${i.weight ?? 0} lb</span>
              <span class="inspect-wpn-notes">${i.equipped ? "Equipped" : "Carried"}</span>
            </div>
          `).join("") || '<p class="loading-text">No tracked inventory.</p>'}
        </div>
      </div>
    `;
  }

  document.getElementById("dmInspectModal")?.classList.add("open");
}

async function kickPlayerFromRoom(memberId) {
  if (!activeDMRoomCode || !db || !memberId) return;
  const ok = await openConfirmModalAsync({
    title: "Kick Player",
    message: "Kick this player from the party room?",
    confirmLabel: "Kick"
  });
  if (!ok) return;
  try {
    await db.collection("campaigns").doc(activeDMRoomCode).collection("members").doc(memberId).delete();
    closeModal("dmInspectModal");
    currentInspectedMemberId = null;
    showStatus("Player removed from party");
  } catch (err) {
    console.error("Kick error:", err);
  }
}

/* ==========================================================================
   HP CALCULATOR, INLINE STEPPERS & REST ACTIONS
   ========================================================================== */

/* --------------------------------------------------------------------------
   CONCENTRATION CHECK PROMPT (linked to HP damage)
   -------------------------------------------------------------------------- */

function getConSaveBonus() {
  const conMod = getModifier(parseInt(document.getElementById("attr_con")?.value, 10) || 10);
  const level = parseInt(document.getElementById("charLevel")?.value, 10) || 1;
  const isProf = !!document.getElementById("save_con")?.checked;
  return conMod + (isProf ? getProfBonus(level) : 0);
}

function dropConcentration(reasonText) {
  const concEl = document.getElementById("spellConcentration");
  if (!concEl) return;
  setFieldInputValue(concEl, "");
  updateConcentrationBanner();
  if (typeof renderMySpells === "function") renderMySpells();
  saveSheet(false);
  if (reasonText) showStatus(reasonText);
}

let concPromptAutoCloseTimer = null;

function closeConcentrationCheckPrompt() {
  if (concPromptAutoCloseTimer) {
    clearTimeout(concPromptAutoCloseTimer);
    concPromptAutoCloseTimer = null;
  }
  const el = document.getElementById("concCheckPrompt");
  if (el) {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 220);
  }
}

function showConcentrationCheckPrompt(damage, spellName) {
  if (concPromptAutoCloseTimer) {
    clearTimeout(concPromptAutoCloseTimer);
    concPromptAutoCloseTimer = null;
  }
  const dc = Math.max(10, Math.floor(damage / 2));
  const baseBonus = getConSaveBonus();
  let useAdvToggle = false;

  // Only one prompt at a time; a new hit replaces the old one with the new DC
  document.getElementById("concCheckPrompt")?.remove();

  const prompt = document.createElement("div");
  prompt.id = "concCheckPrompt";
  prompt.className = "conc-check-prompt";
  prompt.setAttribute("role", "alertdialog");
  prompt.innerHTML = `
    <div class="conc-check-head">
      <span class="conc-check-title">Concentration Check</span>
      <button type="button" class="conc-check-close" aria-label="Dismiss">&times;</button>
    </div>
    <div class="conc-check-body">
      <div class="conc-check-info">
        <span class="conc-check-spell">${escapeHtml(spellName)}</span>
        <span class="conc-check-sub" id="concPromptBonusSub">Took ${damage} damage &middot; CON save ${formatSigned(baseBonus)}</span>
      </div>
      <div class="conc-check-dc">
        <span class="conc-check-dc-lbl">DC</span>
        <strong class="conc-check-dc-val">${dc}</strong>
      </div>
    </div>
    <div class="conc-check-modifiers">
      <button type="button" class="conc-adv-toggle" aria-pressed="false" title="Toggle Advantage (e.g. War Caster or Eldritch Mind)">ADV (War Caster)</button>
      <label class="conc-extra-mod-wrap" title="Additional save bonus (e.g. Aura of Protection)">
        <span>Bonus</span>
        <input type="number" class="conc-extra-mod-input" value="0" min="-10" max="20" />
      </label>
    </div>
    <div class="conc-check-result" style="display:none;"></div>
    <button type="button" class="conc-check-roll-btn">Roll CON Save</button>
  `;
  document.body.appendChild(prompt);
  requestAnimationFrame(() => prompt.classList.add("show"));

  prompt.querySelector(".conc-check-close").addEventListener("click", closeConcentrationCheckPrompt);

  const advBtn = prompt.querySelector(".conc-adv-toggle");
  const modInput = prompt.querySelector(".conc-extra-mod-input");
  const subLabel = prompt.querySelector("#concPromptBonusSub");
  const updateSub = () => {
    const extra = parseInt(modInput?.value, 10) || 0;
    const totalBonus = baseBonus + extra;
    if (subLabel) {
      subLabel.textContent = `Took ${damage} damage · CON save ${formatSigned(totalBonus)}${useAdvToggle ? " (ADV)" : ""}`;
    }
  };

  advBtn?.addEventListener("click", () => {
    useAdvToggle = !useAdvToggle;
    advBtn.classList.toggle("active", useAdvToggle);
    advBtn.setAttribute("aria-pressed", useAdvToggle ? "true" : "false");
    updateSub();
  });
  modInput?.addEventListener("input", updateSub);

  const rollBtn = prompt.querySelector(".conc-check-roll-btn");
  rollBtn.addEventListener("click", () => {
    const extra = parseInt(modInput?.value, 10) || 0;
    const totalBonus = baseBonus + extra;
    const condMode = applyConditionRollMode("save", "con");
    const savedMode = currentDiceMode;
    if (useAdvToggle && condMode !== "autoFail") {
      currentDiceMode = currentDiceMode === "dis" ? "norm" : "adv";
      updateDiceModeUI();
    }
    const { total } = performD20Roll(totalBonus, "CON Save (Concentration)");
    currentDiceMode = savedMode;
    updateDiceModeUI();

    const passed = total >= dc;
    const resultEl = prompt.querySelector(".conc-check-result");
    resultEl.style.display = "block";
    resultEl.className = "conc-check-result " + (passed ? "pass" : "fail");
    resultEl.textContent = passed
      ? `Rolled ${total} vs DC ${dc}: Concentration held!`
      : `Rolled ${total} vs DC ${dc}: Concentration lost.`;
    rollBtn.disabled = true;
    rollBtn.textContent = passed ? "Success" : "Failed";

    if (passed) {
      showStatus(`Concentration held on ${spellName}!`);
    } else {
      dropConcentration(`Concentration on ${spellName} broken!`);
    }
    concPromptAutoCloseTimer = setTimeout(closeConcentrationCheckPrompt, 3200);
  });
}

function showZeroHpDamagePrompt(damage) {
  if (concPromptAutoCloseTimer) {
    clearTimeout(concPromptAutoCloseTimer);
    concPromptAutoCloseTimer = null;
  }
  document.getElementById("concCheckPrompt")?.remove();

  const prompt = document.createElement("div");
  prompt.id = "concCheckPrompt";
  prompt.className = "conc-check-prompt death-dmg-mode";
  prompt.setAttribute("role", "alertdialog");
  prompt.innerHTML = `
    <div class="conc-check-head">
      <span class="conc-check-title">Damage at 0 HP</span>
      <button type="button" class="conc-check-close" aria-label="Dismiss">&times;</button>
    </div>
    <div class="conc-check-body">
      <div class="conc-check-info">
        <span class="conc-check-spell">Unconscious / Dying</span>
        <span class="conc-check-sub">Took ${damage} damage at 0 HP — record Death Save failure(s)</span>
      </div>
    </div>
    <div class="conc-dual-actions">
      <button type="button" class="conc-check-fail-btn" data-fails="1">+1 Failure</button>
      <button type="button" class="conc-check-fail-btn crit" data-fails="2">Melee Crit (+2 Fails)</button>
    </div>
  `;
  document.body.appendChild(prompt);
  requestAnimationFrame(() => prompt.classList.add("show"));
  prompt.querySelector(".conc-check-close")?.addEventListener("click", closeConcentrationCheckPrompt);

  prompt.querySelectorAll(".conc-check-fail-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const add = parseInt(btn.dataset.fails, 10) || 1;
      const failEl = document.getElementById("deathFail");
      if (failEl) {
        const next = Math.min(3, (parseInt(failEl.value, 10) || 0) + add);
        failEl.value = next;
        recalculateAll();
        saveSheet(false);
        showStatus(next >= 3 ? "3 Death Save Failures!" : `Recorded +${add} Death Save failure.`);
      }
      closeConcentrationCheckPrompt();
    });
  });
}

function handleHpTransitionEffects(prevHp, nextHp, damageTaken = 0) {
  if (prevHp <= 0 && nextHp > 0) {
    const dSucc = document.getElementById("deathSucc");
    const dFail = document.getElementById("deathFail");
    if (dSucc) dSucc.value = 0;
    if (dFail) dFail.value = 0;
  }

  if (damageTaken > 0) {
    const concSpell = getPlainTextFieldValue(document.getElementById("spellConcentration"));
    if (prevHp <= 0) {
      if (concSpell) dropConcentration(`Concentration on ${concSpell} broken at 0 HP!`);
      showZeroHpDamagePrompt(damageTaken);
      return;
    }
    if (nextHp <= 0) {
      closeConcentrationCheckPrompt();
      if (concSpell) {
        dropConcentration(`Dropped to 0 HP — concentration on ${concSpell} broken!`);
      } else {
        showStatus("Dropped to 0 HP!");
      }
      return;
    }
    if (concSpell) {
      showConcentrationCheckPrompt(damageTaken, concSpell);
    }
  }
}

// Manual edits to the Current HP field also trigger concentration checks or 0-HP rules
(function initManualHpConcentrationWatcher() {
  let lastHp = null;
  document.addEventListener("focusin", (e) => {
    if (e.target && e.target.id === "curHp") lastHp = parseInt(e.target.value, 10) || 0;
  });
  document.addEventListener("change", (e) => {
    if (!e.target || e.target.id !== "curHp" || lastHp === null) return;
    const prevHp = lastHp;
    const newHp = parseInt(e.target.value, 10) || 0;
    const dmg = prevHp - newHp;
    lastHp = newHp;
    handleHpTransitionEffects(prevHp, newHp, dmg > 0 ? dmg : 0);
  });
})();

function applyHpChange(type, rawAmt, quiet = false) {
  const amt = Math.abs(parseInt(rawAmt, 10) || 0);
  if (!amt) return;

  const curHpEl = document.getElementById("curHp");
  const maxHpEl = document.getElementById("maxHp");
  const tempHpEl = document.getElementById("tempHp");

  const prevHp = parseInt(curHpEl?.value, 10) || 0;
  let curHp = prevHp;
  const maxHp = parseInt(maxHpEl?.value, 10) || 10;
  const effectiveMaxHp = getEffectiveMaxHp(getActiveConditionEffects(), maxHp);
  let tempHp = parseInt(tempHpEl?.value, 10) || 0;

  if (type === "damage") {
    if (tempHp > 0) {
      if (amt <= tempHp) {
        tempHp -= amt;
      } else {
        const remaining = amt - tempHp;
        tempHp = 0;
        curHp = Math.max(0, curHp - remaining);
      }
    } else {
      curHp = Math.max(0, curHp - amt);
    }
  } else if (type === "heal") {
    curHp = Math.min(effectiveMaxHp, curHp + amt);
    if (!quiet) showStatus(`Healed for ${amt} HP!`);
  } else if (type === "temp") {
    tempHp = Math.max(tempHp, amt);
    if (!quiet) showStatus(`Set Temp HP to ${tempHp}!`);
  }

  if (curHpEl) curHpEl.value = curHp;
  if (tempHpEl) tempHpEl.value = tempHp;

  if (type === "damage") {
    const concSpell = getPlainTextFieldValue(document.getElementById("spellConcentration"));
    handleHpTransitionEffects(prevHp, curHp, amt);
    if (prevHp > 0 && curHp > 0 && !concSpell && !quiet) {
      showStatus(`Took ${amt} damage!`);
    }
  } else if (type === "heal") {
    handleHpTransitionEffects(prevHp, curHp, 0);
  }

  recalculateAll();
  saveSheet(quiet);
}

function applyQuickHpStep(delta) {
  if (delta < 0) applyHpChange("damage", Math.abs(delta), true);
  else if (delta > 0) applyHpChange("heal", delta, true);
}

function applyHpAdjustment(type) {
  const amtInput = document.getElementById("hpModalAmount");
  const amt = parseInt(amtInput?.value, 10);
  if (!amt || isNaN(amt) || amt <= 0) {
    showStatus("Please enter a valid positive HP amount.");
    return;
  }
  applyHpChange(type, amt, false);
  closeModal("hpModal");
}

const DND_FULL_CASTER_SLOTS = [
  [2, 0, 0, 0, 0, 0, 0, 0, 0],
  [3, 0, 0, 0, 0, 0, 0, 0, 0],
  [4, 2, 0, 0, 0, 0, 0, 0, 0],
  [4, 3, 0, 0, 0, 0, 0, 0, 0],
  [4, 3, 2, 0, 0, 0, 0, 0, 0],
  [4, 3, 3, 0, 0, 0, 0, 0, 0],
  [4, 3, 3, 1, 0, 0, 0, 0, 0],
  [4, 3, 3, 2, 0, 0, 0, 0, 0],
  [4, 3, 3, 3, 1, 0, 0, 0, 0],
  [4, 3, 3, 3, 2, 0, 0, 0, 0],
  [4, 3, 3, 3, 2, 1, 0, 0, 0],
  [4, 3, 3, 3, 2, 1, 0, 0, 0],
  [4, 3, 3, 3, 2, 1, 1, 0, 0],
  [4, 3, 3, 3, 2, 1, 1, 0, 0],
  [4, 3, 3, 3, 2, 1, 1, 1, 0],
  [4, 3, 3, 3, 2, 1, 1, 1, 0],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1]
];

const WARLOCK_PACT_TABLE = [
  { slots: 1, level: 1 }, { slots: 2, level: 1 }, { slots: 2, level: 2 }, { slots: 2, level: 2 },
  { slots: 2, level: 3 }, { slots: 2, level: 3 }, { slots: 2, level: 4 }, { slots: 2, level: 4 },
  { slots: 2, level: 5 }, { slots: 2, level: 5 }, { slots: 3, level: 5 }, { slots: 3, level: 5 },
  { slots: 3, level: 5 }, { slots: 3, level: 5 }, { slots: 3, level: 5 }, { slots: 3, level: 5 },
  { slots: 4, level: 5 }, { slots: 4, level: 5 }, { slots: 4, level: 5 }, { slots: 4, level: 5 }
];

function getClassCasterRole(className, subclassName = "") {
  const c = (className || "").toLowerCase();
  const s = (subclassName || "").toLowerCase();
  if (["bard", "cleric", "druid", "sorcerer", "wizard"].some((k) => c.includes(k))) return "full";
  if (c.includes("artificer")) return "half_ceil";
  if (c.includes("paladin") || c.includes("ranger")) return "half";
  if (c.includes("warlock")) return "pact";
  if (s.includes("eldritch knight") || s.includes("arcane trickster") || s.includes("profane soul")) return "third";
  return "none";
}

function getNormalizedClassLevels() {
  if (Array.isArray(myClassLevels) && myClassLevels.length > 0) {
    return myClassLevels.map((c) => ({
      className: c.className || "Fighter",
      subclass: c.subclass || "",
      hitDie: parseInt(c.hitDie, 10) || parseInt(DND_CLASS_DEFAULTS[c.className]?.hitDie, 10) || 8,
      level: Math.min(20, Math.max(1, parseInt(c.level, 10) || 1))
    }));
  }
  const primaryName = getPlainTextFieldValue(document.getElementById("charClass")) || "Adventurer";
  const primarySub = getPlainTextFieldValue(document.getElementById("charSubclass")) || "";
  const hitDie = parseInt(document.getElementById("hitDieSize")?.value, 10) || 8;
  const level = Math.min(20, Math.max(1, parseInt(document.getElementById("charLevel")?.value, 10) || 1));
  return [{ className: primaryName, subclass: primarySub, hitDie, level }];
}

function calculateMulticlassSpellProfile(classTracks) {
  let effectiveCasterLevel = 0;
  let singleCasterLevel = 0;
  let warlockLevel = 0;
  const nonWarlockTracks = (classTracks || []).filter((t) => {
    const role = getClassCasterRole(t.className, t.subclass);
    if (role === "pact") {
      warlockLevel += t.level || 0;
      return false;
    }
    return role !== "none";
  });

  if (nonWarlockTracks.length === 1) {
    const t = nonWarlockTracks[0];
    const role = getClassCasterRole(t.className, t.subclass);
    if (role === "full") singleCasterLevel = t.level;
    else if (role === "half_ceil") singleCasterLevel = Math.ceil(t.level / 2);
    else if (role === "half") singleCasterLevel = t.level >= 2 ? Math.ceil(t.level / 2) : 0;
    else if (role === "third") singleCasterLevel = t.level >= 3 ? Math.ceil(t.level / 3) : 0;
    effectiveCasterLevel = singleCasterLevel;
  } else {
    nonWarlockTracks.forEach((t) => {
      const role = getClassCasterRole(t.className, t.subclass);
      if (role === "full") effectiveCasterLevel += t.level;
      else if (role === "half_ceil") effectiveCasterLevel += Math.ceil(t.level / 2);
      else if (role === "half") effectiveCasterLevel += Math.floor(t.level / 2);
      else if (role === "third") effectiveCasterLevel += Math.floor(t.level / 3);
    });
  }

  const clampedCaster = Math.min(20, Math.max(0, effectiveCasterLevel));
  const slots = clampedCaster > 0 ? [...DND_FULL_CASTER_SLOTS[clampedCaster - 1]] : [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const pact = warlockLevel > 0 ? { ...WARLOCK_PACT_TABLE[Math.min(20, warlockLevel) - 1] } : { slots: 0, level: 1 };
  return { casterLevel: clampedCaster, slots, pact, warlockLevel };
}

function getArcaneRecoveryBudget() {
  const tracks = getNormalizedClassLevels();
  let recoveryClassLvl = 0;
  tracks.forEach((t) => {
    const n = (t.className || "").toLowerCase();
    if (n.includes("wizard") || n.includes("druid")) {
      recoveryClassLvl += t.level || 0;
    }
  });
  if (recoveryClassLvl <= 0) {
    const fallbackName = getPlainTextFieldValue(document.getElementById("charClass")).toLowerCase();
    if (fallbackName.includes("wizard") || fallbackName.includes("druid")) {
      recoveryClassLvl = parseInt(document.getElementById("charLevel")?.value, 10) || 1;
    }
  }
  return recoveryClassLvl > 0 ? Math.max(1, Math.ceil(recoveryClassLvl / 2)) : 0;
}

function resetResourcesForRest(scope) {
  const classRestType = document.getElementById("classPtsRestType")?.value || "long";
  if (classRestType === "short" || (scope === "long" && classRestType === "long")) {
    const classPtsMax = parseInt(document.getElementById("classPtsMax")?.value, 10) || 0;
    const curClassPts = document.getElementById("classPtsCur");
    if (curClassPts && classPtsMax > 0) curClassPts.value = classPtsMax;
  }

  let resChanged = false;
  myCustomResources.forEach((r) => {
    const rType = r.restType || "long";
    if (rType === "short" || (scope === "long" && rType === "long")) {
      if (r.max) {
        r.cur = r.max;
        resChanged = true;
      }
    }
  });
  if (resChanged) renderCustomResources();

  let traitsChanged = false;
  myCharacterTraits.forEach((t) => {
    const tType = t.restType || "long";
    if (t.maxUses > 0 && (tType === "short" || (scope === "long" && (tType === "long" || tType === "dawn")))) {
      t.curUses = t.maxUses;
      traitsChanged = true;
    }
  });
  if (traitsChanged && typeof renderMyTraits === "function") renderMyTraits();
}

let restModalState = {
  mode: "short",
  arcaneSelected: {},
  hdRollsLog: []
};

function switchRestModalMode(mode) {
  restModalState.mode = mode === "long" ? "long" : "short";
  document.getElementById("restTabShortBtn")?.classList.toggle("active", restModalState.mode === "short");
  document.getElementById("restTabLongBtn")?.classList.toggle("active", restModalState.mode === "long");
  const shortPane = document.getElementById("restPaneShort");
  const longPane = document.getElementById("restPaneLong");
  if (shortPane) shortPane.style.display = restModalState.mode === "short" ? "flex" : "none";
  if (longPane) longPane.style.display = restModalState.mode === "long" ? "flex" : "none";
  renderRestModalContent();
}

function getArcaneSelectedCost() {
  return Object.entries(restModalState.arcaneSelected || {}).reduce(
    (sum, [lvl, count]) => sum + (parseInt(lvl, 10) * (parseInt(count, 10) || 0)),
    0
  );
}

function renderRestModalContent() {
  const curHp = parseInt(document.getElementById("curHp")?.value, 10) || 0;
  const maxHp = parseInt(document.getElementById("maxHp")?.value, 10) || 10;
  const effects = getActiveConditionEffects();
  const effectiveMaxHp = getEffectiveMaxHp(effects, maxHp);
  const curHD = parseInt(document.getElementById("hitDiceCur")?.value, 10) || 0;
  const maxHD = parseInt(document.getElementById("hitDiceMax")?.value, 10) || 1;
  const dieSides = parseInt(document.getElementById("hitDieSize")?.value, 10) || 8;
  const conMod = getModifier(parseInt(document.getElementById("attr_con")?.value, 10) || 10);

  // Short Rest UI
  const hpBadge = document.getElementById("shortRestHpBadge");
  if (hpBadge) {
    hpBadge.textContent = effectiveMaxHp < maxHp
      ? `HP: ${curHp} / ${effectiveMaxHp} (Exh Halved)`
      : `HP: ${curHp} / ${effectiveMaxHp}`;
  }
  const hdRemain = document.getElementById("shortRestHdRemain");
  if (hdRemain) hdRemain.textContent = `Hit Dice: ${curHD} / ${maxHD} (d${dieSides} ${formatSigned(conMod)})`;

  const rollOneBtn = document.getElementById("shortRestRollOneHdBtn");
  const spendAllBtn = document.getElementById("shortRestSpendAllBtn");
  const canSpendHd = curHD > 0 && curHp < effectiveMaxHp;
  if (rollOneBtn) rollOneBtn.disabled = curHD <= 0;
  if (spendAllBtn) spendAllBtn.disabled = !canSpendHd;

  const logEl = document.getElementById("shortRestHdLog");
  if (logEl) {
    logEl.textContent = restModalState.hdRollsLog.length > 0
      ? restModalState.hdRollsLog.join(" | ")
      : `Each die rolls 1d${dieSides} ${formatSigned(conMod)} (min 1 HP, capped at ${effectiveMaxHp} HP).`;
  }

  const pactCur = parseInt(document.getElementById("pactSlotsCur")?.value, 10) || 0;
  const pactMax = parseInt(document.getElementById("pactSlotsMax")?.value, 10) || 0;
  const pactCard = document.getElementById("shortRestPactCard");
  if (pactCard) {
    pactCard.style.display = pactMax > 0 ? "flex" : "none";
    const pactPrev = document.getElementById("shortRestPactPreview");
    if (pactPrev) pactPrev.textContent = `${pactCur} / ${pactMax} → ${pactMax}`;
  }

  // Arcane / Natural Recovery
  const budget = getArcaneRecoveryBudget() || Math.max(1, Math.ceil((parseInt(document.getElementById("charLevel")?.value, 10) || 1) / 2));
  const usedBudget = getArcaneSelectedCost();
  const budgetPill = document.getElementById("shortRestArcaneBudget");
  if (budgetPill) budgetPill.textContent = `Used ${usedBudget} / ${budget} lvl`;

  const arcaneCb = document.getElementById("shortRestArcaneCb");
  const arcaneBody = document.getElementById("shortRestArcaneBody");
  if (arcaneBody) arcaneBody.style.display = arcaneCb?.checked ? "block" : "none";

  const arcaneGrid = document.getElementById("shortRestArcaneSlotsGrid");
  if (arcaneGrid) {
    const btns = [];
    for (let lvl = 1; lvl <= 5; lvl++) {
      const sMax = parseInt(document.getElementById(`slot${lvl}_max`)?.value, 10) || 0;
      const sCur = parseInt(document.getElementById(`slot${lvl}_cur`)?.value, 10) || 0;
      const picked = restModalState.arcaneSelected[lvl] || 0;
      const missing = Math.max(0, sMax - sCur - picked);
      if (sMax > 0) {
        const disabled = missing <= 0 || (usedBudget + lvl > budget);
        btns.push(`
          <button type="button" class="rest-arcane-slot-btn ${picked > 0 ? "selected" : ""}" data-arcane-lvl="${lvl}" ${disabled && picked === 0 ? "disabled" : ""}>
            Lvl ${lvl} (${sCur + picked}/${sMax}) ${picked > 0 ? `+${picked}` : "+1"}
          </button>
        `);
      }
    }
    arcaneGrid.innerHTML = btns.length ? btns.join("") : `<span class="rest-hint-text">No expended 1st–5th level slots to recover.</span>`;
  }

  // Resources preview (Short & Long)
  const shortNames = [];
  const longNames = [];
  const classPoolName = getPlainTextFieldValue(document.getElementById("classResourceName")) || "Class Pool";
  const classPoolMax = parseInt(document.getElementById("classPtsMax")?.value, 10) || 0;
  const classRestType = document.getElementById("classPtsRestType")?.value || "long";
  if (classPoolMax > 0) {
    if (classRestType === "short") shortNames.push(`${classPoolName} (${classPoolMax})`);
    if (classRestType === "short" || classRestType === "long") longNames.push(`${classPoolName} (${classPoolMax})`);
  }
  myCustomResources.forEach((r) => {
    const rName = stripRichHtmlToPlainText(r.name);
    if (!rName || !r.max) return;
    const rt = r.restType || "long";
    if (rt === "short") shortNames.push(`${rName} (${r.max})`);
    if (rt === "short" || rt === "long") longNames.push(`${rName} (${r.max})`);
  });
  myCharacterTraits.forEach((t) => {
    const tName = stripRichHtmlToPlainText(t.name);
    if (!tName || !(t.maxUses > 0)) return;
    const rt = t.restType || "long";
    if (rt === "short") shortNames.push(`${tName} (${t.maxUses})`);
    if (rt === "short" || rt === "long" || rt === "dawn") longNames.push(`${tName} (${t.maxUses})`);
  });

  const shortResEl = document.getElementById("shortRestResourcesList");
  if (shortResEl) shortResEl.textContent = shortNames.length ? `Resets: ${shortNames.join(", ")}` : "No Short Rest resources configured (set Class Pool or Custom Counter to SR).";
  const longResEl = document.getElementById("longRestResourcesList");
  if (longResEl) longResEl.textContent = longNames.length ? `Resets: ${longNames.join(", ")}` : "All standard rest pools will reset to max.";

  // Long Rest preview grid
  const reduceExh = !!document.getElementById("longRestExhaustionCb")?.checked;
  const curExh = getExhaustionLevel();
  const nextExh = reduceExh && curExh > 0 ? curExh - 1 : curExh;
  const nextEffects = { ...effects, maxHp: nextExh >= 4 ? "half" : null };
  const nextMaxHp = getEffectiveMaxHp(nextEffects, maxHp);
  const recoveredHd = Math.min(maxHD, curHD + Math.max(1, Math.floor(maxHD / 2)));

  const exhCb = document.getElementById("longRestExhaustionCb");
  const exhLbl = document.getElementById("longRestExhaustionLabel");
  if (exhCb) exhCb.disabled = curExh === 0;
  if (exhLbl) {
    exhLbl.textContent = curExh > 0
      ? `Food & water consumed: Reduce Exhaustion (${curExh} → ${nextExh})`
      : "No Exhaustion levels active";
  }

  const longGrid = document.getElementById("longRestSummaryGrid");
  if (longGrid) {
    longGrid.innerHTML = `
      <div class="rest-long-stat-box"><small>Hit Points</small><strong>${curHp} → ${nextMaxHp}${nextMaxHp < maxHp ? " (Exh 4+)" : ""}</strong></div>
      <div class="rest-long-stat-box"><small>Hit Dice (+Half)</small><strong>${curHD} → ${recoveredHd} / ${maxHD} d${dieSides}</strong></div>
      <div class="rest-long-stat-box"><small>Spell &amp; Pact Slots</small><strong>All Restored to Max</strong></div>
      <div class="rest-long-stat-box"><small>Temp HP &amp; Death Saves</small><strong>Cleared (0 / 0)</strong></div>
    `;
  }
}

function rollHitDieInRestModal(untilFull = false) {
  const curHDEl = document.getElementById("hitDiceCur");
  const curHpEl = document.getElementById("curHp");
  const maxHpEl = document.getElementById("maxHp");
  const dieSides = parseInt(document.getElementById("hitDieSize")?.value, 10) || 8;
  const conMod = getModifier(parseInt(document.getElementById("attr_con")?.value, 10) || 10);

  let curHD = parseInt(curHDEl?.value, 10) || 0;
  let curHp = parseInt(curHpEl?.value, 10) || 0;
  const maxHp = parseInt(maxHpEl?.value, 10) || 10;
  const effectiveMaxHp = getEffectiveMaxHp(getActiveConditionEffects(), maxHp);

  if (curHD <= 0) {
    showStatus("No Hit Dice remaining!");
    return;
  }

  let spent = 0;
  let totalGain = 0;
  const prevHp = curHp;
  do {
    const roll = Math.floor(Math.random() * dieSides) + 1;
    const healed = Math.max(1, roll + conMod);
    curHD -= 1;
    curHp = Math.min(effectiveMaxHp, curHp + healed);
    spent += 1;
    totalGain += healed;
    restModalState.hdRollsLog.push(`d${dieSides}(${roll})${formatSigned(conMod)}=+${healed}`);
  } while (untilFull && curHD > 0 && curHp < effectiveMaxHp);

  if (curHDEl) curHDEl.value = curHD;
  if (curHpEl) curHpEl.value = curHp;
  handleHpTransitionEffects(prevHp, curHp, 0);
  addDiceHistory(`Short Rest (${spent}d${dieSides})`, `+${curHp - prevHp} HP`);
  recalculateAll();
  saveSheet(true);
  renderRestModalContent();
}

function executeShortRest() {
  const pactMax = parseInt(document.getElementById("pactSlotsMax")?.value, 10) || 0;
  const pactCurEl = document.getElementById("pactSlotsCur");
  if (pactCurEl && pactMax > 0) pactCurEl.value = pactMax;
  updatePactSlotPips();

  if (document.getElementById("shortRestArcaneCb")?.checked) {
    Object.entries(restModalState.arcaneSelected || {}).forEach(([lvlStr, count]) => {
      const lvl = parseInt(lvlStr, 10);
      const add = parseInt(count, 10) || 0;
      if (lvl >= 1 && lvl <= 9 && add > 0) {
        const curEl = document.getElementById(`slot${lvl}_cur`);
        const maxVal = parseInt(document.getElementById(`slot${lvl}_max`)?.value, 10) || 0;
        if (curEl) {
          curEl.value = Math.min(maxVal, (parseInt(curEl.value, 10) || 0) + add);
          updateSlotPips(lvl);
        }
      }
    });
  }

  resetResourcesForRest("short");
  recalculateAll();
  saveSheet(false);
  closeModal("restModal");
  if (typeof playRestSound === "function") playRestSound("short");
  showStatus("Short Rest Complete!");
}

function executeLongRest() {
  const exEl = document.getElementById("exhaustionLevel");
  const shouldReduceEx = document.getElementById("longRestExhaustionCb")?.checked !== false;
  if (exEl && shouldReduceEx) {
    const curEx = parseInt(exEl.value, 10) || 0;
    if (curEx > 0) exEl.value = curEx - 1;
  }

  const maxHp = parseInt(document.getElementById("maxHp")?.value, 10) || 10;
  const effectiveMaxHp = getEffectiveMaxHp(getActiveConditionEffects(), maxHp);
  const curHpEl = document.getElementById("curHp");
  const prevHp = parseInt(curHpEl?.value, 10) || 0;
  if (curHpEl) curHpEl.value = effectiveMaxHp;
  handleHpTransitionEffects(prevHp, effectiveMaxHp, 0);

  const tempHpEl = document.getElementById("tempHp");
  if (tempHpEl) tempHpEl.value = 0;

  const maxHD = parseInt(document.getElementById("hitDiceMax")?.value, 10) || 1;
  const curHDEl = document.getElementById("hitDiceCur");
  if (curHDEl) {
    let curHD = parseInt(curHDEl.value, 10) || 0;
    curHD = Math.min(maxHD, curHD + Math.max(1, Math.floor(maxHD / 2)));
    curHDEl.value = curHD;
  }

  for (let lvl = 1; lvl <= 9; lvl++) {
    const maxVal = parseInt(document.getElementById(`slot${lvl}_max`)?.value, 10) || 0;
    const curEl = document.getElementById(`slot${lvl}_cur`);
    if (curEl) curEl.value = maxVal;
    updateSlotPips(lvl);
  }

  const pactMax = parseInt(document.getElementById("pactSlotsMax")?.value, 10) || 0;
  const pactCurEl = document.getElementById("pactSlotsCur");
  if (pactCurEl) pactCurEl.value = pactMax;
  updatePactSlotPips();

  const dSucc = document.getElementById("deathSucc");
  const dFail = document.getElementById("deathFail");
  if (dSucc) dSucc.value = 0;
  if (dFail) dFail.value = 0;

  resetResourcesForRest("long");
  recalculateAll();
  saveSheet(false);
  closeModal("restModal");
  if (typeof playRestSound === "function") playRestSound("long");
  showStatus("Long Rest Complete! Vitals & Slots Restored.");
}

function openRestModal(mode = "short") {
  restModalState = {
    mode: mode === "long" ? "long" : "short",
    arcaneSelected: {},
    hdRollsLog: []
  };
  const arcaneCb = document.getElementById("shortRestArcaneCb");
  if (arcaneCb) arcaneCb.checked = false;
  const exhCb = document.getElementById("longRestExhaustionCb");
  if (exhCb) exhCb.checked = getExhaustionLevel() > 0;
  switchRestModalMode(restModalState.mode);
  document.getElementById("restModal")?.classList.add("open");
}

function applyShortRest() {
  openRestModal("short");
}

function applyLongRest() {
  openRestModal("long");
}

/* ==========================================================================
   INTERACTIVE LEVEL-UP & MULTICLASS WIZARD
   ========================================================================== */

let levelUpDraft = null;

function isClassAsiLevel(className, classLevel) {
  const c = (className || "").toLowerCase();
  if ([4, 8, 12, 16, 19].includes(classLevel)) return true;
  if (c.includes("fighter") && [6, 14].includes(classLevel)) return true;
  if (c.includes("rogue") && classLevel === 10) return true;
  return false;
}

function getFixedAvgHpGain(hitDie, conMod) {
  return Math.max(1, Math.floor(hitDie / 2) + 1 + conMod);
}

function openLevelUpModal() {
  const currentTotal = Math.min(20, Math.max(1, parseInt(document.getElementById("charLevel")?.value, 10) || 1));
  if (currentTotal >= 20) {
    showStatus("Already at maximum Level 20!");
    return;
  }

  const tracks = getNormalizedClassLevels();
  const conMod = getModifier(parseInt(document.getElementById("attr_con")?.value, 10) || 10);
  const firstTrack = tracks[0] || { className: "Fighter", subclass: "", hitDie: 10, level: currentTotal };

  levelUpDraft = {
    tracks: tracks.map((t) => ({ ...t })),
    advancingIndex: 0,
    hpGain: getFixedAvgHpGain(firstTrack.hitDie, conMod),
    asiAdds: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    unlockedApiFeatures: []
  };

  const multiSelect = document.getElementById("lvlUpMulticlassSelect");
  if (multiSelect) {
    multiSelect.innerHTML = DND_CLASSES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)} (d${DND_CLASS_DEFAULTS[c]?.hitDie || 8})</option>`).join("");
  }

  renderLevelUpModal();
  fetchUnlockedFeaturesForDraft();
  document.getElementById("levelUpModal")?.classList.add("open");
}

function getDraftUpdatedTracks() {
  if (!levelUpDraft) return [];
  return levelUpDraft.tracks.map((t, i) => ({
    ...t,
    level: i === levelUpDraft.advancingIndex ? Math.min(20, t.level + 1) : t.level
  }));
}

async function fetchUnlockedFeaturesForDraft() {
  if (!levelUpDraft) return;
  const targetTrack = getDraftUpdatedTracks()[levelUpDraft.advancingIndex];
  if (!targetTrack) return;
  const slug = (targetTrack.className || "").toLowerCase().replace(/[^a-z]+/g, "-");
  if (!slug) return;
  const data = await fetchAPI(`https://www.dnd5eapi.co/api/classes/${slug}/levels/${targetTrack.level}`);
  if (data && Array.isArray(data.features)) {
    levelUpDraft.unlockedApiFeatures = data.features.map((f) => ({
      name: f.name,
      url: f.url,
      type: `${targetTrack.className} (Lvl ${targetTrack.level})`
    }));
    renderUnlockedFeaturesList();
  }
}

function renderUnlockedFeaturesList() {
  const container = document.getElementById("lvlUpUnlockedFeaturesList");
  if (!container || !levelUpDraft) return;
  const targetTrack = getDraftUpdatedTracks()[levelUpDraft.advancingIndex];
  if (!targetTrack) return;
  const clsLower = (targetTrack.className || "").toLowerCase();
  const subName = (targetTrack.subclass || "").trim();
  const existingNames = new Set(myCharacterTraits.map((t) => stripRichHtmlToPlainText(t.name).toLowerCase()));

  const candidates = [];
  const seen = new Set();
  const pushUnique = (item) => {
    const key = item.name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      candidates.push(item);
    }
  };

  // Prioritize exact-level subclass features, then earlier unlocked subclass features not yet added.
  if (subName && typeof getSubclassFeaturesAtLevel === "function") {
    getSubclassFeaturesAtLevel(targetTrack.className, subName, targetTrack.level).forEach((f) => {
      pushUnique({ name: f.name, type: `${subName} (Lvl ${f.lvl})`, url: "", desc: f.desc, maxUses: f.maxUses || 0, restType: f.restType || "long" });
    });
    getSubclassFeaturesUpToLevel(targetTrack.className, subName, targetTrack.level).forEach((f) => {
      if (!existingNames.has(f.name.toLowerCase())) {
        pushUnique({ name: f.name, type: `${subName} (Lvl ${f.lvl})`, url: "", desc: f.desc, maxUses: f.maxUses || 0, restType: f.restType || "long" });
      }
    });
  }

  (levelUpDraft.unlockedApiFeatures || []).forEach((f) => pushUnique(f));

  (allTraitsCache || BUILTIN_TRAITS).forEach((t) => {
    if (t.subclass && subName && t.subclass.toLowerCase() !== subName.toLowerCase()) return;
    if (t.subclass && !subName) return;
    const matchesClass = (t.classes || []).some((c) => clsLower.includes(c.toLowerCase())) ||
      (t.type || "").toLowerCase().includes(clsLower);
    if (matchesClass) {
      pushUnique({ name: t.name, type: t.type || "Class Feature", url: t.url || "", desc: t.desc || "", maxUses: t.maxUses || 0, restType: t.restType || "long" });
    }
  });

  if (candidates.length === 0) {
    container.innerHTML = `<span class="rest-hint-text">No cached features matched for ${escapeHtml(targetTrack.className)}. Use "+ Add Ability" on Tab 2 for custom features.</span>`;
    return;
  }

  container.innerHTML = candidates.slice(0, 14).map((f) => {
    const added = existingNames.has(f.name.toLowerCase());
    return `
      <div class="lvlup-feature-item">
        <div class="lvlup-feature-meta">
          <strong>${escapeHtml(f.name)}</strong>
          <small>${escapeHtml(f.type || "Class Feature")}</small>
        </div>
        <button type="button" class="btn ${added ? "btn-ghost" : "btn-gold-subtle"} btn-xs lvlup-add-feature-btn" data-feat-name="${escapeHtml(f.name)}" data-feat-type="${escapeHtml(f.type || "Class Feature")}" data-feat-url="${escapeHtml(f.url || "")}" ${added ? "disabled" : ""}>
          ${added ? "Added" : "+ Add to Features"}
        </button>
      </div>
    `;
  }).join("");
}

function renderLevelUpModal() {
  if (!levelUpDraft) return;
  const oldTotal = levelUpDraft.tracks.reduce((sum, t) => sum + t.level, 0);
  const updatedTracks = getDraftUpdatedTracks();
  const newTotal = updatedTracks.reduce((sum, t) => sum + t.level, 0);
  const oldProf = getProfBonus(oldTotal);
  const newProf = getProfBonus(newTotal);
  const advancingTrack = updatedTracks[levelUpDraft.advancingIndex];
  const conMod = getModifier((parseInt(document.getElementById("attr_con")?.value, 10) || 10) + (levelUpDraft.asiAdds.con || 0));

  const sumBadge = document.getElementById("lvlUpSummaryBadge");
  if (sumBadge) {
    sumBadge.textContent = `Level ${oldTotal} → ${newTotal} (PB ${formatSigned(newProf)}${newProf > oldProf ? " ↑" : ""})`;
  }

  const tracksBox = document.getElementById("lvlUpClassTracksList");
  if (tracksBox) {
    tracksBox.innerHTML = levelUpDraft.tracks.map((t, idx) => {
      const isAdv = idx === levelUpDraft.advancingIndex;
      const subOpts = typeof getSubclassesForClass === "function" ? getSubclassesForClass(t.className) : [];
      const listId = `lvlUpSubList_${idx}`;
      return `
        <div class="lvlup-track-row ${isAdv ? "advancing" : ""}">
          <div class="lvlup-track-info">
            <strong>${escapeHtml(t.className)}</strong>
            <span class="rest-stat-pill">Lvl ${t.level}${isAdv ? ` → ${t.level + 1}` : ""} (d${t.hitDie})</span>
            <input type="text" class="handout-form-input lvlup-subclass-input" data-track-idx="${idx}" list="${listId}" value="${escapeHtml(t.subclass || "")}" placeholder="Subclass..." />
            <datalist id="${listId}">
              ${subOpts.map((sc) => `<option value="${escapeHtml(sc)}"></option>`).join("")}
            </datalist>
          </div>
          <button type="button" class="btn ${isAdv ? "btn-primary" : "btn-outline"} btn-xs lvlup-select-track-btn" data-track-idx="${idx}">
            ${isAdv ? "Advancing (+1)" : "Advance (+1)"}
          </button>
        </div>
      `;
    }).join("");
  }

  const oldMaxHp = parseInt(document.getElementById("maxHp")?.value, 10) || 10;
  const hpGainInput = document.getElementById("lvlUpHpGainInput");
  if (hpGainInput) hpGainInput.value = levelUpDraft.hpGain;
  const hpPreview = document.getElementById("lvlUpHpPreview");
  if (hpPreview) hpPreview.textContent = `Max HP: ${oldMaxHp} → ${oldMaxHp + (parseInt(levelUpDraft.hpGain, 10) || 0)}`;
  const hpDetail = document.getElementById("lvlUpHpDetail");
  if (hpDetail && advancingTrack) {
    hpDetail.textContent = `Advancing ${advancingTrack.className} uses d${advancingTrack.hitDie} + CON (${formatSigned(conMod)})`;
  }

  // ASI Milestone Check
  const isAsi = advancingTrack && isClassAsiLevel(advancingTrack.className, advancingTrack.level);
  const asiCard = document.getElementById("lvlUpAsiCard");
  if (asiCard) {
    asiCard.style.display = isAsi ? "flex" : "none";
    if (isAsi) {
      const usedPts = Object.values(levelUpDraft.asiAdds).reduce((s, n) => s + n, 0);
      const budgetPill = document.getElementById("lvlUpAsiBudgetPill");
      if (budgetPill) budgetPill.textContent = `${Math.max(0, 2 - usedPts)} Points Left`;
      const asiGrid = document.getElementById("lvlUpAsiGrid");
      if (asiGrid) {
        asiGrid.innerHTML = ["str", "dex", "con", "int", "wis", "cha"].map((s) => {
          const base = parseInt(document.getElementById(`attr_${s}`)?.value, 10) || 10;
          const add = levelUpDraft.asiAdds[s] || 0;
          return `
            <div class="lvlup-asi-cell">
              <span><strong>${s.toUpperCase()}</strong> ${base + add}${add > 0 ? ` (+${add})` : ""}</span>
              <div class="lvlup-asi-btns">
                <button type="button" class="btn btn-ghost btn-xs lvlup-asi-step" data-stat="${s}" data-delta="-1" ${add <= 0 ? "disabled" : ""}>-</button>
                <button type="button" class="btn btn-gold-subtle btn-xs lvlup-asi-step" data-stat="${s}" data-delta="1" ${usedPts >= 2 || base + add >= 20 ? "disabled" : ""}>+</button>
              </div>
            </div>
          `;
        }).join("");
      }
    }
  }

  // Spell Slots Preview
  const oldProfile = calculateMulticlassSpellProfile(levelUpDraft.tracks);
  const newProfile = calculateMulticlassSpellProfile(updatedTracks);
  const casterPill = document.getElementById("lvlUpCasterTierPill");
  if (casterPill) {
    casterPill.textContent = newProfile.warlockLevel > 0
      ? `Caster Lvl ${newProfile.casterLevel} • Pact ${newProfile.pact.slots}×L${newProfile.pact.level}`
      : `Caster Lvl ${newProfile.casterLevel}`;
  }
  const slotsBox = document.getElementById("lvlUpSlotsPreview");
  if (slotsBox) {
    const chips = [];
    for (let i = 0; i < 9; i++) {
      if (newProfile.slots[i] > 0 || oldProfile.slots[i] > 0) {
        const changed = newProfile.slots[i] !== oldProfile.slots[i];
        chips.push(`<span class="lvlup-slot-chip ${changed ? "changed" : ""}">L${i + 1}: ${oldProfile.slots[i]}→${newProfile.slots[i]}</span>`);
      }
    }
    if (newProfile.pact.slots > 0) {
      chips.push(`<span class="lvlup-slot-chip changed">Pact: ${newProfile.pact.slots}× (L${newProfile.pact.level})</span>`);
    }
    slotsBox.innerHTML = chips.length ? chips.join("") : `<span class="rest-hint-text">Martial progression (no standard spellcasting slots).</span>`;
  }

  renderUnlockedFeaturesList();
}

function confirmLevelUp() {
  if (!levelUpDraft) return;
  const updatedTracks = getDraftUpdatedTracks();
  const newTotal = updatedTracks.reduce((sum, t) => sum + t.level, 0);
  myClassLevels = updatedTracks;

  // Apply ASI adds first so CON mod affects HP if adjusted, plus manual hpGain
  ["str", "dex", "con", "int", "wis", "cha"].forEach((s) => {
    const add = levelUpDraft.asiAdds[s] || 0;
    if (add > 0) {
      const el = document.getElementById(`attr_${s}`);
      if (el) el.value = Math.min(20, (parseInt(el.value, 10) || 10) + add);
    }
  });

  const hpGain = Math.max(1, parseInt(levelUpDraft.hpGain, 10) || 1);
  const maxHpEl = document.getElementById("maxHp");
  const curHpEl = document.getElementById("curHp");
  if (maxHpEl) maxHpEl.value = (parseInt(maxHpEl.value, 10) || 10) + hpGain;
  if (curHpEl) curHpEl.value = (parseInt(curHpEl.value, 10) || 0) + hpGain;

  const classLabel = updatedTracks.length > 1
    ? updatedTracks.map((t) => `${t.className} ${t.level}`).join(" / ")
    : updatedTracks[0].className;
  const subLabel = updatedTracks.length > 1
    ? updatedTracks.map((t) => t.subclass).filter(Boolean).join(" / ")
    : (updatedTracks[0].subclass || "");

  setFieldVal("charClass", classLabel);
  if (subLabel) setFieldVal("charSubclass", subLabel);
  const lvlEl = document.getElementById("charLevel");
  if (lvlEl) lvlEl.value = newTotal;
  const hdSizeEl = document.getElementById("hitDieSize");
  if (hdSizeEl && updatedTracks[0]) hdSizeEl.value = String(updatedTracks[0].hitDie);
  const hdMaxEl = document.getElementById("hitDiceMax");
  const hdCurEl = document.getElementById("hitDiceCur");
  if (hdMaxEl) hdMaxEl.value = newTotal;
  if (hdCurEl) hdCurEl.value = Math.min(newTotal, (parseInt(hdCurEl.value, 10) || 0) + 1);
  lastSyncedHitDiceLevel = newTotal;

  if (document.getElementById("lvlUpApplySlotsCb")?.checked) {
    const profile = calculateMulticlassSpellProfile(updatedTracks);
    for (let i = 0; i < 9; i++) {
      const lvl = i + 1;
      const oldMax = parseInt(document.getElementById(`slot${lvl}_max`)?.value, 10) || 0;
      const oldCur = parseInt(document.getElementById(`slot${lvl}_cur`)?.value, 10) || 0;
      const nextMax = profile.slots[i];
      const maxEl = document.getElementById(`slot${lvl}_max`);
      const curEl = document.getElementById(`slot${lvl}_cur`);
      if (maxEl) maxEl.value = nextMax;
      if (curEl) curEl.value = Math.min(nextMax, oldCur + Math.max(0, nextMax - oldMax));
      updateSlotPips(lvl);
    }
    if (profile.pact.slots > 0) {
      const pMaxEl = document.getElementById("pactSlotsMax");
      const pCurEl = document.getElementById("pactSlotsCur");
      const pLvlEl = document.getElementById("pactSlotLevel");
      if (pMaxEl) pMaxEl.value = profile.pact.slots;
      if (pCurEl) pCurEl.value = profile.pact.slots;
      if (pLvlEl) pLvlEl.value = String(profile.pact.level || 1);
      updatePactSlotPips();
    }
  }

  recalculateAll();
  saveSheet(false);
  closeModal("levelUpModal");
  showStatus(`Welcome to Level ${newTotal}! (+${hpGain} Max HP)`);
  levelUpDraft = null;
}

/* ==========================================================================
   MULTI-PLATFORM IMPORTERS
   ========================================================================== */

function setFieldVal(id, value) {
  const el = document.getElementById(id);
  if (el) setFieldInputValue(el, value);
}

function importFromPconParchment(parsed) {
  const data = Array.isArray(parsed) ? parsed[0] : (parsed.character || parsed.data || parsed);
  if (!data) throw new Error("Unrecognized parchment format");

  resetSheet();

  const charName = data.name || data.charName || "Imported Character";
  setFieldVal("charName", charName);
  if (data.level || data.charLevel) setFieldVal("charLevel", data.level || data.charLevel);
  if (data.race || data.charRace) setFieldVal("charRace", data.race || data.charRace);
  if (data.class || data.charClass) setFieldVal("charClass", data.class || data.charClass);

  const stats = ["str", "dex", "con", "int", "wis", "cha"];
  stats.forEach((s) => {
    const val = data.stats?.[s] || data.attributes?.[s]?.score || data[`attr_${s}`] || 10;
    setFieldVal(`attr_${s}`, val);
  });

  if (data.hp || data.maxHp) {
    const max = data.hp?.max || data.maxHp || 10;
    const cur = data.hp?.cur || data.curHp || max;
    setFieldVal("maxHp", max);
    setFieldVal("curHp", cur);
  }

  if (Array.isArray(data.spells)) myCharacterSpells = data.spells;
  if (Array.isArray(data.traits)) myCharacterTraits = data.traits;
  if (Array.isArray(data.weapons)) myCharacterWeapons = data.weapons;

  recalculateAll();
  renderWeapons();
  renderMySpells();
  renderMyTraits();
  saveSheet(false);
  showStatus("Imported from PC on Parchment!");
}

function importFromDnDBeyond(parsed) {
  const d = parsed.data || parsed;
  if (!d) throw new Error("Invalid D&D Beyond format");

  resetSheet();

  setFieldVal("charName", d.name || "D&D Beyond Character");
  if (d.race?.fullName || d.race?.baseName) setFieldVal("charRace", d.race.fullName || d.race.baseName);
  if (d.background?.definition?.name) setFieldVal("charBackground", d.background.definition.name);
  if (d.alignmentId || d.alignment) setFieldVal("charAlignment", d.alignment || "");
  if (typeof d.currentXp === "number") setFieldVal("charExp", d.currentXp);

  if (Array.isArray(d.classes) && d.classes.length > 0) {
    const primary = d.classes[0];
    const totalLvl = d.classes.reduce((s, c) => s + (c.level || 1), 0);
    const classStr = d.classes.length > 1
      ? d.classes.map((c) => `${c.definition?.name || "Class"} ${c.level || 1}`).join(" / ")
      : (primary.definition?.name || "");
    setFieldVal("charClass", classStr);
    setFieldVal("charSubclass", primary.subclassDefinition?.name || "");
    setFieldVal("charLevel", totalLvl || 1);
    if (primary.definition?.hitDice) setFieldVal("hitDieSize", String(primary.definition.hitDice));
    myClassLevels = d.classes.map((c) => ({
      className: c.definition?.name || "Fighter",
      subclass: c.subclassDefinition?.name || "",
      level: c.level || 1,
      hitDie: c.definition?.hitDice || DND_CLASS_DEFAULTS[c.definition?.name]?.hitDie || 8
    }));
  }

  const statMap = ["str", "dex", "con", "int", "wis", "cha"];
  if (Array.isArray(d.stats)) {
    d.stats.forEach((s, idx) => {
      const statCode = statMap[idx];
      const bonus = (Array.isArray(d.bonusStats) && d.bonusStats[idx]?.value) || 0;
      const ovr = Array.isArray(d.overrideStats) && d.overrideStats[idx]?.value;
      if (statCode) setFieldVal(`attr_${statCode}`, ovr || ((s.value || 10) + bonus));
    });
  }

  if (d.race?.weightSpeeds?.normal?.walk) {
    setFieldVal("charSpeed", d.race.weightSpeeds.normal.walk);
  }
  if (d.armorClass) setFieldVal("ac", d.armorClass);

  // Import saving throw & skill proficiencies from D&D Beyond modifiers
  const skillSubTypeToRowId = {
    acrobatics: "row_acro", "animal-handling": "row_anim", arcana: "row_arca",
    athletics: "row_athl", deception: "row_dece", history: "row_hist",
    insight: "row_ins", intimidation: "row_inti", investigation: "row_inv",
    medicine: "row_medi", nature: "row_natu", perception: "row_perc",
    performance: "row_perf", persuasion: "row_pers", religion: "row_reli",
    "sleight-of-hand": "row_slei", stealth: "row_stea", survival: "row_surv"
  };
  const allMods = Object.values(d.modifiers || {}).flat().filter(Boolean);
  allMods.forEach((m) => {
    const sub = (m.subType || "").toLowerCase();
    if (m.type === "proficiency") {
      if (sub.endsWith("-saving-throws")) {
        const key = sub.replace("-saving-throws", "").slice(0, 3);
        const cb = document.getElementById(`save_${key}`);
        if (cb) cb.checked = true;
      } else if (skillSubTypeToRowId[sub]) {
        const cb = document.querySelector(`#${skillSubTypeToRowId[sub]} .prof-cb`);
        if (cb) cb.checked = true;
      }
    } else if (m.type === "expertise" && skillSubTypeToRowId[sub]) {
      const exp = document.querySelector(`#${skillSubTypeToRowId[sub]} .exp-cb`);
      if (exp) exp.checked = true;
    }
  });

  const baseHp = d.baseHitPoints || 10;
  const bonusHp = d.bonusHitPoints || 0;
  const totalMax = baseHp + bonusHp;
  setFieldVal("maxHp", totalMax);
  setFieldVal("curHp", Math.max(0, totalMax - (d.removedHitPoints || 0)));
  if (d.temporaryHitPoints) setFieldVal("tempHp", d.temporaryHitPoints);

  // Currencies
  if (d.currencies) {
    ["cp", "sp", "ep", "gp", "pp"].forEach((c) => {
      if (typeof d.currencies[c] === "number") setFieldVal(`coin_${c}`, d.currencies[c]);
    });
  }

  // Spellcasting & Spells
  if (Array.isArray(d.classSpells)) {
    myCharacterSpells = [];
    const statIds = { 1: "STR", 2: "DEX", 3: "CON", 4: "INT", 5: "WIS", 6: "CHA" };
    const firstSpAbility = d.classes?.[0]?.definition?.spellCastingAbilityId;
    if (statIds[firstSpAbility]) setFieldVal("spellAbility", statIds[firstSpAbility]);

    d.classSpells.forEach((grp) => {
      (grp.spells || []).forEach((sEntry) => {
        const def = sEntry.definition;
        if (!def || !def.name) return;
        const lvl = def.level || 0;
        myCharacterSpells.push({
          name: def.name,
          level: lvl,
          type: lvl === 0 ? "Cantrip" : `Level ${lvl} ${def.school || ""}`.trim(),
          casting_time: def.activation?.activationTime ? `${def.activation.activationTime} Action` : "1 Action",
          range: def.range?.rangeValue ? `${def.range.rangeValue} ft` : (def.range?.origin || "Self"),
          duration: def.concentration ? "Concentration" : "Instantaneous",
          concentration: !!def.concentration,
          ritual: !!def.ritual,
          prepared: !!sEntry.prepared || !!sEntry.alwaysPrepared,
          desc: (def.description || "").replace(/<[^>]*>/g, "")
        });
      });
    });
  }

  // Features & Feats
  myCharacterTraits = [];
  (d.classes || []).forEach((cls) => {
    (cls.classFeatures || []).forEach((cf) => {
      const def = cf.definition || cf;
      if (def?.name && (cf.levelScale || !def.hideInSheet)) {
        myCharacterTraits.push({
          name: def.name,
          type: `${cls.definition?.name || "Class"} Feature`,
          desc: (def.snippet || def.description || "").replace(/<[^>]*>/g, ""),
          isExpanded: false
        });
      }
    });
  });
  (d.feats || []).forEach((ft) => {
    const def = ft.definition || ft;
    if (def?.name) {
      myCharacterTraits.push({
        name: def.name,
        type: "Feat",
        desc: (def.snippet || def.description || "").replace(/<[^>]*>/g, ""),
        isExpanded: false
      });
    }
  });

  if (Array.isArray(d.inventory)) {
    myCharacterWeapons = [];
    myStructuredInventory = [];
    const lvl = parseInt(document.getElementById("charLevel")?.value, 10) || 1;
    const prof = getProfBonus(lvl);
    const strVal = parseInt(document.getElementById("attr_str")?.value, 10) || 10;
    const dexVal = parseInt(document.getElementById("attr_dex")?.value, 10) || 10;
    const strMod = getModifier(strVal);
    const dexMod = getModifier(dexVal);

    d.inventory.forEach((item) => {
      if (item.definition?.filterType === "Weapon" && item.equipped) {
        const isRanged = item.definition.attackType === 2;
        const hasFinesse = Array.isArray(item.definition.properties) && item.definition.properties.some((p) => (p.name || "").toLowerCase().includes("finesse"));
        const chosenMod = isRanged ? dexMod : (hasFinesse ? Math.max(strMod, dexMod) : strMod);
        const calcAtk = formatSigned(prof + chosenMod);
        const attackCategory = isRanged ? "Ranged" : "Melee";

        myCharacterWeapons.push({
          name: item.definition.name || "Weapon",
          ability: isRanged ? "dex" : (hasFinesse ? "finesse" : "str"),
          prof: true,
          magic: 0,
          atk: calcAtk,
          dmg: item.definition.damage?.diceString || "1d6",
          type: item.definition.damageType || "",
          notes: `${attackCategory}${item.definition.snippet ? " • " + item.definition.snippet : ""}`
        });
      }
      if (item.definition?.name) {
        myStructuredInventory.push({
          equipped: !!item.equipped,
          name: item.definition.name,
          qty: item.quantity || 1,
          weight: item.definition.weight || 0
        });
      }
    });
  }

  recalculateAll();
  renderWeapons();
  renderMyTraits();
  renderMySpells();
  renderStructuredInventory();
  saveSheet(false);
  showStatus("Imported full sheet from D&D Beyond!");
}

function importFromGenericOrRoll20(parsed) {
  const d = parsed.character || parsed.data || parsed;

  if (!Array.isArray(d.attribs)) {
    importFromPconParchment(d);
    return;
  }

  resetSheet();

  if (d.name) setFieldVal("charName", d.name);

  const getAttr = (name) => d.attribs.find((a) => a.name === name)?.current;
  if (getAttr("class")) setFieldVal("charClass", getAttr("class"));
  if (getAttr("subclass")) setFieldVal("charSubclass", getAttr("subclass"));
  if (getAttr("race")) setFieldVal("charRace", getAttr("race"));
  if (getAttr("background")) setFieldVal("charBackground", getAttr("background"));
  if (getAttr("alignment")) setFieldVal("charAlignment", getAttr("alignment"));
  if (getAttr("level") || getAttr("base_level")) setFieldVal("charLevel", parseInt(getAttr("level") || getAttr("base_level"), 10) || 1);
  if (getAttr("experience")) setFieldVal("charExp", parseInt(getAttr("experience"), 10) || 0);
  if (getAttr("ac")) setFieldVal("ac", parseInt(getAttr("ac"), 10) || 10);
  if (getAttr("speed")) setFieldVal("charSpeed", parseInt(getAttr("speed"), 10) || 30);
  if (getAttr("hp")) {
    setFieldVal("curHp", parseInt(getAttr("hp"), 10) || 10);
    const max = d.attribs.find((a) => a.name === "hp")?.max;
    setFieldVal("maxHp", parseInt(max || getAttr("hp"), 10) || 10);
  }
  if (getAttr("hp_temp")) setFieldVal("tempHp", parseInt(getAttr("hp_temp"), 10) || 0);

  const statNames = { str: "strength", dex: "dexterity", con: "constitution", int: "intelligence", wis: "wisdom", cha: "charisma" };
  Object.keys(statNames).forEach((short) => {
    const v = getAttr(statNames[short]);
    if (v) setFieldVal(`attr_${short}`, parseInt(v, 10) || 10);
    const saveProf = getAttr(`${statNames[short]}_save_prof`);
    if (saveProf && saveProf !== "0") {
      const cb = document.getElementById(`save_${short}`);
      if (cb) cb.checked = true;
    }
  });

  // Currencies
  ["cp", "sp", "ep", "gp", "pp"].forEach((c) => {
    const v = getAttr(c);
    if (v) setFieldVal(`coin_${c}`, parseInt(v, 10) || 0);
  });

  // Roll20 Spell Slots
  for (let lvl = 1; lvl <= 9; lvl++) {
    const maxS = parseInt(getAttr(`lvl${lvl}_slots_total`), 10) || 0;
    const expS = parseInt(getAttr(`lvl${lvl}_slots_expended`), 10) || 0;
    if (maxS > 0) {
      setFieldVal(`slot${lvl}_max`, maxS);
      setFieldVal(`slot${lvl}_cur`, Math.max(0, maxS - expS));
      updateSlotPips(lvl);
    }
  }

  // Repeating Weapons, Traits, & Spells
  const atkRows = {};
  const traitRows = {};
  const spellRows = {};
  d.attribs.forEach((a) => {
    let m;
    if ((m = a.name?.match(/^repeating_attack_([^_]+)_(.+)$/))) {
      atkRows[m[1]] = atkRows[m[1]] || {};
      atkRows[m[1]][m[2]] = a.current;
    } else if ((m = a.name?.match(/^repeating_traits_([^_]+)_(.+)$/))) {
      traitRows[m[1]] = traitRows[m[1]] || {};
      traitRows[m[1]][m[2]] = a.current;
    } else if ((m = a.name?.match(/^repeating_spell-(\d+|cantrip)_([^_]+)_(.+)$/))) {
      const key = m[1] + "_" + m[2];
      spellRows[key] = spellRows[key] || { level: m[1] === "cantrip" ? 0 : parseInt(m[1], 10) };
      spellRows[key][m[3]] = a.current;
    }
  });

  const parsedWpns = Object.values(atkRows).filter((w) => w.atkname).map((w) => ({
    name: w.atkname,
    ability: "manual",
    prof: true,
    magic: 0,
    atk: w.atkbonus ? formatSigned(parseInt(w.atkbonus, 10) || 0) : "+0",
    dmg: w.dmgbase || "1d6",
    type: w.dmgtype || "",
    notes: w.atk_desc || ""
  }));
  if (parsedWpns.length > 0) myCharacterWeapons = parsedWpns;

  const parsedTraits = Object.values(traitRows).filter((t) => t.name).map((t) => ({
    name: t.name,
    type: t.source || "Feature",
    desc: t.description || "",
    isExpanded: false
  }));
  if (parsedTraits.length > 0) myCharacterTraits = parsedTraits;

  const parsedSpells = Object.values(spellRows).filter((s) => s.spellname).map((s) => ({
    name: s.spellname,
    level: s.level || 0,
    type: s.level === 0 ? "Cantrip" : `Level ${s.level} ${s.spellschool || ""}`.trim(),
    casting_time: s.spellcastingtime || "1 Action",
    range: s.spellrange || "30 ft",
    duration: s.spellduration || "Instant",
    concentration: Boolean(s.spellconcentration && s.spellconcentration !== "0"),
    ritual: Boolean(s.spellritual && s.spellritual !== "0"),
    prepared: Boolean(s.spellprepared && s.spellprepared !== "0"),
    desc: s.spelldescription || ""
  }));
  if (parsedSpells.length > 0) myCharacterSpells = parsedSpells;

  recalculateAll();
  renderWeapons();
  renderMyTraits();
  renderMySpells();
  saveSheet(false);
  showStatus("Imported full Roll20 / Character JSON!");
}

/* ==========================================================================
   DIRECT MODAL OPEN HANDLERS
   ========================================================================== */

function openPartyModal() {
  updatePartyStatusUI();
  const modal = document.getElementById("partyModal");
  if (modal) {
    if (activeDMRoomCode && !connectedCampaignRoom) {
      modal.querySelector('.party-mode-tabs .sub-tab[data-sub="party-dm-view"]')?.click();
    }
    modal.classList.add("open");
  }
}

function openSpellModal() {
  const input = document.getElementById("spellSearchInput");
  if (input) input.value = "";
  loadAllSpells();
  filterAndRenderSpells("");
  document.getElementById("spellModal")?.classList.add("open");
  setTimeout(() => input?.focus(), 60);
}

function openTraitModal() {
  const input = document.getElementById("traitSearchInput");
  if (input) input.value = "";
  loadAllTraits();
  filterAndRenderTraits("");
  document.getElementById("traitModal")?.classList.add("open");
  setTimeout(() => input?.focus(), 60);
}

/* ==========================================================================
   MASTER CLICK EVENT DELEGATION
   ========================================================================== */

document.addEventListener("click", async (e) => {
  // 1. MAIN WORKSPACE TABS ROUTING
  const mainTab = e.target.closest(".main-tab");
  if (mainTab && mainTab.dataset.target) {
    e.preventDefault();
    switchMainTab(mainTab.dataset.target);
    return;
  }

  // 2. SUBTABS ROUTING
  const subTab = e.target.closest(".sub-tab");
  if (subTab && subTab.dataset.sub) {
    e.preventDefault();
    const parentContainer = subTab.closest(".subtab-controls");
    if (parentContainer) {
      parentContainer.querySelectorAll(".sub-tab").forEach((b) => b.classList.remove("active"));
      subTab.classList.add("active");
      const parentScope = parentContainer.parentElement;
      parentScope.querySelectorAll(".subtab-page").forEach((p) => p.classList.remove("active"));
      document.getElementById(subTab.dataset.sub)?.classList.add("active");
    }
    return;
  }

  // 3. TRAIT & SPELL CATEGORY FILTER PILLS
  const catPill = e.target.closest(".cat-pill");
  if (catPill) {
    const bar = catPill.parentElement;
    bar.querySelectorAll(".cat-pill").forEach((p) => p.classList.remove("active"));
    catPill.classList.add("active");

    if (bar.id === "traitCategoryFilterBar") {
      activeTraitCategoryFilter = catPill.dataset.filter || "all";
      renderMyTraits();
    } else if (bar.id === "spellLevelFilterBar") {
      activeSpellLevelFilter = catPill.dataset.lvl || "all";
      renderMySpells();
    }
    return;
  }

  // Proficient-Only Skills Filter Button
  if (e.target.id === "filterProficientSkillsBtn") {
    filterProficientSkillsOnly = !filterProficientSkillsOnly;
    e.target.classList.toggle("active", filterProficientSkillsOnly);
    filterSkillsMatrix();
    return;
  }

  // 4. FOOTER QUICKNAV
  const footerBtn = e.target.closest(".footer-nav-btn");
  if (footerBtn && footerBtn.dataset.tab) {
    e.preventDefault();
    switchMainTab(footerBtn.dataset.tab);
    const map = {
      attr: ".attributes-group",
      skills: ".skills-attribute-matrix",
      traits: "#tab-traits",
      spells: "#tab-spells",
      journal: "#tab-journal"
    };
    if (footerBtn.dataset.scroll && map[footerBtn.dataset.scroll]) {
      document.querySelector(map[footerBtn.dataset.scroll])?.scrollIntoView({ behavior: "smooth" });
    }
    return;
  }

  // Modal Close Buttons
  if (e.target.classList.contains("modal-close-btn") || e.target.closest(".modal-close-btn")) {
    e.preventDefault();
    const modalEl = e.target.closest(".modal-backdrop");
    modalEl?.classList.remove("open");
    if (e.target.closest("#dmInspectModal")) currentInspectedMemberId = null;
    if (modalEl?.id === "confirmActionModal" && typeof activeConfirmCancelCallback === "function") {
      const cb = activeConfirmCancelCallback;
      activeConfirmCallback = null;
      activeConfirmCancelCallback = null;
      cb();
    }
    return;
  }
  if (e.target.classList.contains("modal-backdrop")) {
    e.preventDefault();
    e.target.classList.remove("open");
    if (e.target.id === "dmInspectModal") currentInspectedMemberId = null;
    if (e.target.id === "confirmActionModal" && typeof activeConfirmCancelCallback === "function") {
      const cb = activeConfirmCancelCallback;
      activeConfirmCallback = null;
      activeConfirmCancelCallback = null;
      cb();
    }
    return;
  }

  // Command Palette Trigger & Items
  if (e.target.id === "commandPaletteBtn" || e.target.closest("#commandPaletteBtn")) {
    e.preventDefault();
    openCommandPalette();
    return;
  }

  const cmdItem = e.target.closest(".cmd-palette-item");
  if (cmdItem) {
    const idx = parseInt(cmdItem.dataset.idx, 10);
    if (!isNaN(idx) && currentQuickSearchResults[idx]) {
      navigateToSearchedThing(currentQuickSearchResults[idx]);
    }
    return;
  }

  // Global Concentration Clear Button
  if (e.target.id === "clearConcentrationBtn" || e.target.closest("#globalConcentrationBanner")) {
    const concEl = document.getElementById("spellConcentration");
    if (concEl) {
      setFieldInputValue(concEl, "");
      updateConcentrationBanner();
      renderMySpells();
      saveSheet(false);
      showStatus("Concentration Ended");
    }
    return;
  }

  // Spell Card Concentration Toggle Button
  const spellConcBtn = e.target.closest(".spell-conc-btn");
  if (spellConcBtn) {
    const sName = spellConcBtn.dataset.spellName || "";
    const concEl = document.getElementById("spellConcentration");
    if (concEl) {
      if (getPlainTextFieldValue(concEl).toLowerCase() === sName.toLowerCase()) {
        setFieldInputValue(concEl, "");
        showStatus("Concentration Ended");
      } else {
        setFieldInputValue(concEl, sName);
        showStatus(`Concentrating on ${sName}!`);
      }
      updateConcentrationBanner();
      renderMySpells();
      saveSheet(false);
    }
    return;
  }

  // Auto-Calculate Spell Save DC & Spell Attack Bonus
  if (e.target.id === "autoCalcSpellStatsBtn") {
    syncSpellStatsFromAbility(false);
    return;
  }

  // Roll Spell Attack Button
  if (e.target.id === "rollSpellAttackBtn") {
    const bonus = parseInt(document.getElementById("spellAtkBonus")?.value, 10) || 0;
    applyConditionRollMode("attack");
    performD20Roll(bonus, "Spell Attack");
    return;
  }

  // 1-Click Weapon Attack Roll & Damage Roll Buttons
  const wpnAtkBtn = e.target.closest(".wpn-roll-atk-btn");
  if (wpnAtkBtn) {
    const idx = parseInt(wpnAtkBtn.dataset.index, 10);
    const wpn = myCharacterWeapons[idx] || {};
    const name = stripRichHtmlToPlainText(wpn.name) || "Weapon";
    if (wpn.ammoResName) {
      const ammoCounter = myCustomResources.find(
        (r) => stripRichHtmlToPlainText(r?.name || "").toLowerCase() === wpn.ammoResName.toLowerCase()
      );
      if (ammoCounter) {
        const curAmmo = parseInt(ammoCounter.cur, 10) || 0;
        if (curAmmo <= 0) {
          showStatus(`Out of ${stripRichHtmlToPlainText(ammoCounter.name)}! Reload or restock.`, 3500);
        } else {
          ammoCounter.cur = curAmmo - 1;
          renderCustomResources();
          saveSheet(true);
        }
      }
    }
    const numMatch = String(wpn.atk || "").match(/[+-]?\d+/);
    const bonus = numMatch ? parseInt(numMatch[0], 10) : 0;
    applyConditionRollMode("attack");
    const atkRes = performD20Roll(bonus, `${name} Atk`);
    if (atkRes.chosen === 20) {
      lastWeaponCritIndex = idx;
      const rawDmg = stripRichHtmlToPlainText(wpn.dmg) || "1d6";
      const critDmg = doubleDamageDiceFormula(rawDmg);
      showStatus(`CRITICAL HIT (${name})! Damage dice doubled!`, {
        actionLabel: `Roll Crit (${critDmg})`,
        duration: 6000,
        onAction: () => {
          lastWeaponCritIndex = null;
          rollCustomFormula(critDmg, `${name} CRIT Dmg`);
        }
      });
    } else {
      lastWeaponCritIndex = null;
    }
    return;
  }

  const wpnDmgBtn = e.target.closest(".wpn-roll-dmg-btn");
  if (wpnDmgBtn) {
    const idx = parseInt(wpnDmgBtn.dataset.index, 10);
    const wpn = myCharacterWeapons[idx] || {};
    const name = stripRichHtmlToPlainText(wpn.name) || "Weapon";
    const rawDmg = stripRichHtmlToPlainText(wpn.dmg) || "1d6";
    if (lastWeaponCritIndex === idx) {
      lastWeaponCritIndex = null;
      rollCustomFormula(doubleDamageDiceFormula(rawDmg), `${name} CRIT Dmg`);
    } else {
      rollCustomFormula(rawDmg, `${name} Dmg`);
    }
    return;
  }

  // TOP BAR COMMAND BUTTONS & LIVE PARTY DOCK ACTIONS
  if (e.target.id === "partyModalBtn" || e.target.closest("#partyModalBtn") || e.target.id === "dockOpenFullPartyBtn") {
    e.preventDefault();
    openPartyModal();
    return;
  }

  if (e.target.id === "dockCopyCodeBtn" || e.target.id === "copyPlayerRoomCodeBtn") {
    const code = connectedCampaignRoom || activeDMRoomCode;
    if (code) {
      navigator.clipboard.writeText(code).then(() => showStatus(`Room Code ${code} Copied!`));
    }
    return;
  }

  if (e.target.id === "dockCopyLinkBtn" || e.target.closest("#dockCopyLinkBtn") ||
      e.target.id === "copyInviteLinkBtn" || e.target.closest("#copyInviteLinkBtn") ||
      e.target.id === "copyDMInviteLinkBtn" || e.target.closest("#copyDMInviteLinkBtn")) {
    copyRoomInviteLink(connectedCampaignRoom || activeDMRoomCode);
    return;
  }

  if (e.target.id === "dockToggleCollapseBtn") {
    isPartyDockCollapsed = !isPartyDockCollapsed;
    e.target.innerHTML = isPartyDockCollapsed ? "&#9660;" : "&#9650;";
    const body = document.getElementById("livePartyDockBody");
    if (body) body.style.display = isPartyDockCollapsed ? "none" : "flex";
    return;
  }

  if (e.target.id === "dockLeaveRoomBtn") {
    if (connectedCampaignRoom) await leaveCampaignRoom();
    if (activeDMRoomCode) await closeDMCampaignRoom();
    return;
  }

  // Party Map Quick Open / Link / Join & DM Roll Request Actions
  if (e.target.id === "dockOpenPartyMapBtn" || e.target.closest("#dockOpenPartyMapBtn") || e.target.id === "mapJoinLinkedBtn") {
    switchMainTab("tab-owlbear");
    const targetMap = linkedPartyMapRoomId || activeMapRoomId;
    if (targetMap && typeof openMapRoom === "function") openMapRoom(targetMap);
    return;
  }

  if (e.target.id === "mapLinkActiveBtn") {
    if (activeDMRoomCode) {
      const targetId = activeMapRoomId || ("MAP-" + activeDMRoomCode);
      if (typeof saveSavedMapsRegistry === "function") {
        const reg = getSavedMapsRegistry();
        if (!reg.some((m) => m.id === targetId)) {
          reg.unshift({ id: targetId, name: `${activeDMRoomCode} Party Map`, updatedAt: Date.now() });
          saveSavedMapsRegistry(reg);
        }
      }
      openMapRoom(targetId);
      linkMapToCampaignRoom(targetId, activeMapState?.name || `${activeDMRoomCode} Map`);
      showStatus(`Linked Map ${targetId} to Party Room ${activeDMRoomCode}!`);
    }
    return;
  }

  if (e.target.id === "dmSendRollRequestBtn") {
    if (!db || !activeDMRoomCode) {
      showStatus("Host a DM room first to request party rolls.");
      return;
    }
    const sel = document.getElementById("dmRollReqTypeSelect");
    const dcVal = document.getElementById("dmRollReqDcInput")?.value.trim() || "";
    const reqKey = sel?.value || "save:wis";
    const label = sel?.options[sel.selectedIndex]?.text || "Check";
    const payload = {
      id: "req_" + Date.now(),
      reqKey,
      label,
      dc: dcVal,
      issuedAt: Date.now()
    };
    await ensureAuthenticated();
    await db.collection("campaigns").doc(activeDMRoomCode).set({ rollRequest: payload }, { merge: true });
    if (typeof sendPartyChatMessage === "function") {
      sendPartyChatMessage(`⚡ **DM Requests Roll:** ${label}${dcVal ? ` (DC ${dcVal})` : ""}`, "chat").catch(() => {});
    }
    showStatus(`Sent Roll Request: ${label}!`);
    return;
  }

  if (e.target.id === "dmRollReqAcceptBtn" && activeDmRollRequest) {
    executeDmRequestedRoll(activeDmRollRequest);
    return;
  }

  if (e.target.id === "dmRollReqDismissBtn") {
    if (activeDmRollRequest) window._lastHandledRollRequestId = activeDmRollRequest.id;
    const banner = document.getElementById("dmRollRequestBanner");
    if (banner) banner.hidden = true;
    return;
  }

  // Dock member pill click: ONLY opens inspect modal if user is the verified DM of the room
  const dockPill = e.target.closest(".dock-member-pill.dm-clickable");
  if (dockPill && activeDMRoomCode) {
    const memberId = dockPill.dataset.memberId;
    if (memberId) openInspectModal(memberId);
    return;
  }

  // Recent Room Chips (1-Click Rejoin)
  const recentChip = e.target.closest(".recent-room-chip");
  if (recentChip && recentChip.dataset.room) {
    const code = recentChip.dataset.room;
    const dmTabActive = document.getElementById("party-dm-view")?.classList.contains("active");
    if (dmTabActive) {
      await startDMLiveListener(code, false);
    } else {
      await joinCampaignRoom(code);
    }
    return;
  }

  // DM Quick-Adjust Buttons on Player Cards
  const dmQuickBtn = e.target.closest(".dm-quick-btn");
  if (dmQuickBtn) {
    e.stopPropagation();
    const memberId = dmQuickBtn.dataset.memberId;
    const act = dmQuickBtn.dataset.dmAct;
    const delta = parseInt(dmQuickBtn.dataset.delta, 10) || 0;
    await dmQuickAdjustPlayer(memberId, act, delta);
    return;
  }

  if (e.target.id === "authModalBtn" || e.target.closest("#authModalBtn")) {
    setAuthError("");
    document.getElementById("authModal")?.classList.add("open");
    return;
  }

  if (e.target.id === "saveBtn" || e.target.closest("#saveBtn")) {
    saveSheet(false);
    return;
  }

  if (e.target.id === "loadBtn" || e.target.closest("#loadBtn")) {
    renderCharList();
    document.getElementById("loadModal")?.classList.add("open");
    return;
  }

  if (e.target.id === "newBtn" || e.target.closest("#newBtn")) {
    openNewCharChoiceModal();
    return;
  }

  if (e.target.id === "heroWizardBtn" || e.target.closest("#heroWizardBtn")) {
    openCharWizard();
    return;
  }

  if (e.target.id === "loadModalWizardBtn" || e.target.closest("#loadModalWizardBtn")) {
    closeModal("loadModal");
    openCharWizard();
    return;
  }

  if (e.target.id === "printSheetBtn" || e.target.closest("#printSheetBtn")) {
    window.print();
    return;
  }

function exportCharacterJson() {
  const roster = getRoster();
  const currentChar = roster[activeCharId] || {
    id: activeCharId,
    name: "Character",
    avatar: myCharacterAvatar,
    fields: getCurrentSheetData(),
    spells: myCharacterSpells,
    traits: myCharacterTraits,
    weapons: myCharacterWeapons,
    customResources: myCustomResources,
    structuredInventory: myStructuredInventory,
    companions: myCompanions,
    conditions: myActiveConditions,
    classLevels: myClassLevels,
    blurredPills: myBlurredPills
  };
  const blob = new Blob([JSON.stringify({ character: currentChar, allRoster: roster }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(currentChar.name || "character").toLowerCase().replace(/\s+/g, "_")}-backup.json`;
  a.click();
  URL.revokeObjectURL(url);
  showStatus("Character JSON Exported");
}

  // Export Character JSON (from menu, modal, or shortcut)
  if (e.target.id === "exportJsonMenuItem" || e.target.closest("#exportJsonMenuItem") ||
      e.target.id === "modalExportJsonBtn" || e.target.closest("#modalExportJsonBtn") ||
      e.target.id === "backupBtn" || e.target.closest("#backupBtn")) {
    exportCharacterJson();
    document.getElementById("exportDropdownMenu")?.classList.remove("open");
    document.getElementById("exportBtn")?.setAttribute("aria-expanded", "false");
    return;
  }

  // Toggle Mobile Secondary Tools Menu
  if (e.target.id === "mobileToolsMenuBtn" || e.target.closest("#mobileToolsMenuBtn")) {
    const tools = document.getElementById("commandSecondaryTools");
    const btn = document.getElementById("mobileToolsMenuBtn");
    if (tools) {
      const isOpen = tools.classList.toggle("open");
      if (btn) btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    }
    return;
  }

  // Close Mobile Tools Drawer if clicked outside
  if (!e.target.closest(".command-right-utilities")) {
    const tools = document.getElementById("commandSecondaryTools");
    if (tools && tools.classList.contains("open")) {
      tools.classList.remove("open");
      document.getElementById("mobileToolsMenuBtn")?.setAttribute("aria-expanded", "false");
    }
  }

  // Toggle Export Dropdown Menu
  if (e.target.id === "exportBtn" || e.target.closest("#exportBtn")) {
    const menu = document.getElementById("exportDropdownMenu");
    const btn = document.getElementById("exportBtn");
    if (menu) {
      const isOpen = menu.classList.toggle("open");
      if (btn) btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    }
    return;
  }

  // Toggle Theme Dropdown Menu
  if (e.target.id === "themeDropdownBtn" || e.target.closest("#themeDropdownBtn")) {
    const menu = document.getElementById("themeDropdownMenu");
    const btn = document.getElementById("themeDropdownBtn");
    if (menu) {
      const isOpen = menu.classList.toggle("open");
      if (btn) btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    }
    return;
  }

  // Select Theme from Custom Dropdown Menu
  const themeMenuItem = e.target.closest(".theme-menu-item[data-theme]");
  if (themeMenuItem) {
    const themeKey = themeMenuItem.dataset.theme;
    if (themeKey) {
      applyTheme(themeKey);
    }
    document.getElementById("themeDropdownMenu")?.classList.remove("open");
    document.getElementById("themeDropdownBtn")?.setAttribute("aria-expanded", "false");
    return;
  }

  // Close Theme Dropdown if clicked outside
  if (!e.target.closest("#themeDropdownWrapper")) {
    const menu = document.getElementById("themeDropdownMenu");
    if (menu && menu.classList.contains("open")) {
      menu.classList.remove("open");
      document.getElementById("themeDropdownBtn")?.setAttribute("aria-expanded", "false");
    }
  }

  // Export Statblock Formats from Dropdown Menu
  const statblockItem = e.target.closest(".export-menu-item[data-format]");
  if (statblockItem) {
    const format = statblockItem.dataset.format || "markdown";
    openDiscordExportModal(format);
    document.getElementById("exportDropdownMenu")?.classList.remove("open");
    document.getElementById("exportBtn")?.setAttribute("aria-expanded", "false");
    return;
  }

  if (e.target.id === "openStatblockModalMenuItem" || e.target.closest("#openStatblockModalMenuItem")) {
    openDiscordExportModal("markdown");
    document.getElementById("exportDropdownMenu")?.classList.remove("open");
    document.getElementById("exportBtn")?.setAttribute("aria-expanded", "false");
    return;
  }

  // Close Export Dropdown if clicked outside
  if (!e.target.closest(".export-dropdown-wrapper")) {
    const menu = document.getElementById("exportDropdownMenu");
    if (menu && menu.classList.contains("open")) {
      menu.classList.remove("open");
      document.getElementById("exportBtn")?.setAttribute("aria-expanded", "false");
    }
  }

  if (e.target.id === "importHubBtn" || e.target.closest("#importHubBtn")) {
    const pTxt = document.getElementById("parchmentJsonInput");
    const dTxt = document.getElementById("dndbeyondJsonInput");
    const rTxt = document.getElementById("roll20JsonInput");
    if (pTxt) pTxt.value = "";
    if (dTxt) dTxt.value = "";
    if (rTxt) rTxt.value = "";
    document.getElementById("importHubModal")?.classList.add("open");
    return;
  }

  if (e.target.id === "deleteBtn" || e.target.closest("#deleteBtn")) {
    const roster = getRoster();
    const name = roster[activeCharId]?.name || "this character";
    openConfirmModal({
      title: "Delete Character",
      message: `Permanently delete "${name}"?`,
      confirmLabel: "Delete",
      onConfirm: () => {
        const freshRoster = getRoster();
        delete freshRoster[activeCharId];
        saveRoster(freshRoster);
        const remaining = Object.keys(freshRoster);
        if (remaining.length > 0) {
          activeCharId = remaining[0];
          localStorage.setItem(ACTIVE_CHAR_ID_KEY, activeCharId);
          loadSheet();
        } else {
          resetSheet();
        }
        renderCharList();
      }
    });
    return;
  }

  if (e.target.id === "cancelImportHubBtn" || e.target.closest("#cancelImportHubBtn") || e.target.id === "cancelDnDBeyondBtn") {
    closeModal("importHubModal");
    return;
  }

  if (e.target.id === "parseParchmentBtn") {
    const txt = document.getElementById("parchmentJsonInput")?.value.trim();
    if (!txt) { showStatus("Please paste the character JSON or select a file first.", 3500); return; }
    try {
      importFromPconParchment(JSON.parse(txt));
      closeModal("importHubModal");
    } catch (err) {
      showStatus("Invalid JSON format. Please verify the copied text.", 3800);
    }
    return;
  }

  if (e.target.id === "parseDnDBeyondBtn") {
    const txt = document.getElementById("dndbeyondJsonInput")?.value.trim();
    if (!txt) { showStatus("Please paste the D&D Beyond character JSON or select a file first.", 3500); return; }
    try {
      importFromDnDBeyond(JSON.parse(txt));
      closeModal("importHubModal");
    } catch (err) {
      showStatus("Invalid D&D Beyond JSON format. Please verify the copied text.", 3800);
    }
    return;
  }

  if (e.target.id === "parseRoll20Btn") {
    const txt = document.getElementById("roll20JsonInput")?.value.trim();
    if (!txt) { showStatus("Please paste the JSON first.", 3500); return; }
    try {
      importFromGenericOrRoll20(JSON.parse(txt));
      closeModal("importHubModal");
    } catch (err) {
      showStatus("Invalid JSON format.", 3800);
    }
    return;
  }

  if (e.target.id === "generateShareCodeBtn" || e.target.closest("#generateShareCodeBtn")) {
    const menu = document.getElementById("exportDropdownMenu");
    if (menu) {
      menu.classList.remove("open");
      document.getElementById("exportBtn")?.setAttribute("aria-expanded", "false");
    }
    generateShareCode();
    return;
  }

  if (e.target.id === "importShareCodeBtn" || e.target.closest("#importShareCodeBtn")) {
    importFromShareCode();
    return;
  }

  if (e.target.id === "closeShareCodeModal" || e.target.closest("#closeShareCodeModal")) {
    document.getElementById("shareCodeModal")?.classList.remove("open");
    return;
  }

  if (e.target.id === "copyShareCodeBtn" || e.target.closest("#copyShareCodeBtn")) {
    const code = document.getElementById("shareCodeValue")?.textContent.trim() || "";
    if (code) {
      navigator.clipboard.writeText(code).then(() => showStatus("Code Copied!")).catch(() => showStatus(code));
    }
    return;
  }

  // Compendium & Custom Additions
  if (e.target.id === "addSpellBtn" || e.target.closest("#addSpellBtn") || e.target.closest(".btn-add-spell")) {
    e.preventDefault();
    openSpellModal();
    return;
  }

  if (e.target.id === "addTraitBtn" || e.target.closest("#addTraitBtn")) {
    e.preventDefault();
    openTraitModal();
    return;
  }

  if (e.target.id === "addCustomSpellBtn" || e.target.closest("#addCustomSpellBtn")) {
    myCharacterSpells.push({
      name: "New Spell",
      type: "Cantrip",
      casting_time: "1 Action",
      range: "30 ft",
      duration: "Instantaneous",
      desc: ""
    });
    saveSheet(false);
    renderMySpells();
    closeModal("spellModal");
    return;
  }

  if (e.target.id === "addCustomTraitBtn" || e.target.closest("#addCustomTraitBtn")) {
    myCharacterTraits.push({
      name: "New Ability",
      type: "Class Feature",
      desc: "",
      isExpanded: false
    });
    saveSheet(false);
    renderMyTraits();
    closeModal("traitModal");
    return;
  }

  // Custom Resource Counter Add / Delete
  if (e.target.id === "addCustomResourceBtn") {
    myCustomResources.push({ name: "Counter", cur: 3, max: 3, restType: "long" });
    renderCustomResources();
    saveSheet(false);
    return;
  }
  if (e.target.classList.contains("custom-res-del")) {
    const idx = parseInt(e.target.dataset.index, 10);
    myCustomResources.splice(idx, 1);
    renderCustomResources();
    saveSheet(false);
    return;
  }

  // Structured Inventory & Currency Purse Actions
  if (e.target.id === "coinConverterBtn") {
    const panel = document.getElementById("coinConverterPanel");
    if (panel) panel.hidden = !panel.hidden;
    return;
  }
  if (e.target.id === "coinSpendBtn") {
    adjustCoinPurse("spend", document.getElementById("coinConvAmount")?.value, document.getElementById("coinConvDenom")?.value);
    return;
  }
  if (e.target.id === "coinAddBtn") {
    adjustCoinPurse("add", document.getElementById("coinConvAmount")?.value, document.getElementById("coinConvDenom")?.value);
    return;
  }
  if (e.target.id === "coinUpconvertBtn") {
    consolidateCoinPurse();
    return;
  }
  if (e.target.id === "addInventoryItemBtn") {
    myStructuredInventory.push({ equipped: true, name: "", qty: 1, weight: 1, ignoreWeight: false });
    renderStructuredInventory();
    saveSheet(false);
    return;
  }
  if (e.target.classList.contains("inv-bag-btn")) {
    const idx = parseInt(e.target.dataset.index, 10);
    if (myStructuredInventory[idx]) {
      myStructuredInventory[idx].ignoreWeight = !myStructuredInventory[idx].ignoreWeight;
      renderStructuredInventory();
      saveSheet(true);
      showStatus(myStructuredInventory[idx].ignoreWeight ? "Excluded from carry weight (Bag of Holding)" : "Included in carry weight");
    }
    return;
  }
  if (e.target.classList.contains("inv-attune-btn")) {
    const idx = parseInt(e.target.dataset.index, 10);
    const item = myStructuredInventory[idx];
    const itemName = stripRichHtmlToPlainText(item?.name || "").trim();
    if (!item || !itemName) {
      showStatus("Name this item first before attuning it.");
      return;
    }
    let matchedSlot = -1;
    let emptySlot = -1;
    for (let s = 1; s <= 3; s++) {
      const cb = document.getElementById(`attune_cb_${s}`);
      const inp = document.getElementById(`attune_item_${s}`);
      const curName = getPlainTextFieldValue(inp).trim();
      if (cb?.checked && curName.toLowerCase() === itemName.toLowerCase()) {
        matchedSlot = s;
        break;
      }
      if (emptySlot === -1 && (!cb?.checked || !curName)) {
        emptySlot = s;
      }
    }
    if (matchedSlot !== -1) {
      document.getElementById(`attune_cb_${matchedSlot}`).checked = false;
      setFieldInputValue(document.getElementById(`attune_item_${matchedSlot}`), "");
      showStatus(`Unattuned ${itemName}`);
    } else if (emptySlot !== -1) {
      document.getElementById(`attune_cb_${emptySlot}`).checked = true;
      setFieldInputValue(document.getElementById(`attune_item_${emptySlot}`), itemName);
      showStatus(`Attuned to ${itemName}`);
    } else {
      showStatus("All 3 Attunement slots are in use! Unattune an item first.", 3500);
      return;
    }
    recalculateAll();
    renderStructuredInventory();
    saveSheet(true);
    return;
  }
  if (e.target.classList.contains("inv-item-delete")) {
    const idx = parseInt(e.target.dataset.index, 10);
    const removed = myStructuredInventory.splice(idx, 1)[0];
    renderStructuredInventory();
    saveSheet(false);
    if (removed) {
      showStatus(`Removed "${stripRichHtmlToPlainText(removed.name) || "Item"}"`, {
        actionLabel: "Undo",
        duration: 5000,
        onAction: () => {
          myStructuredInventory.splice(Math.min(idx, myStructuredInventory.length), 0, removed);
          renderStructuredInventory();
          saveSheet(false);
        }
      });
    }
    return;
  }

  // Companions Add / Delete / Combat / Map Spawn
  if (e.target.id === "addCompanionBtn") {
    myCompanions.push({
      name: "New Companion / Creature",
      type: "Beast (CR 1/4)",
      ac: 13,
      hp: "15 / 15",
      speed: "40 ft.",
      notes: "STR 12 (+1) DEX 15 (+2) CON 12 (+1)\nKeen Hearing and Smell. Bite: +4 to hit, 1d6+2 piercing."
    });
    renderCompanions();
    saveSheet(false);
    showStatus("Creature Added!");
    return;
  }
  if (e.target.classList.contains("comp-hp-step")) {
    const idx = parseInt(e.target.dataset.index, 10);
    const delta = parseInt(e.target.dataset.delta, 10) || 0;
    const comp = myCompanions[idx];
    if (comp) {
      const m = String(comp.hp || "10 / 10").match(/(-?\d+)\s*(?:\/\s*(\d+))?/);
      let cur = m ? parseInt(m[1], 10) : 10;
      const max = m && m[2] ? parseInt(m[2], 10) : null;
      cur = Math.max(0, max !== null ? Math.min(max, cur + delta) : cur + delta);
      comp.hp = max !== null ? `${cur} / ${max}` : String(cur);
      renderCompanions();
      saveSheet(true);
    }
    return;
  }
  if (e.target.classList.contains("comp-roll-btn")) {
    const idx = parseInt(e.target.dataset.index, 10);
    const comp = myCompanions[idx];
    if (comp) {
      const cName = stripRichHtmlToPlainText(comp.name) || "Companion";
      const notesPlain = stripRichHtmlToPlainText(comp.notes || "");
      const atkMatch = notesPlain.match(/([+-]\d+)\s*to\s*hit/i);
      const dmgMatch = notesPlain.match(/(\d+d\d+(?:\s*[+-]\s*\d+)?)/i);
      const bonus = atkMatch ? parseInt(atkMatch[1], 10) : 0;
      performD20Roll(bonus, `${cName} Atk`);
      if (dmgMatch) {
        setTimeout(() => rollCustomFormula(dmgMatch[1], `${cName} Dmg`), 50);
      }
    }
    return;
  }
  if (e.target.classList.contains("comp-spawn-map-btn")) {
    const idx = parseInt(e.target.dataset.index, 10);
    const comp = myCompanions[idx];
    if (comp) {
      const cName = stripRichHtmlToPlainText(comp.name) || "Companion";
      const mono = cName.split(/\s+/).map((w) => w[0] || "").join("").slice(0, 2).toUpperCase() || "CP";
      if (!activeMapState && typeof openMapRoom === "function") {
        const reg = typeof getSavedMapsRegistry === "function" ? getSavedMapsRegistry() : [];
        const targetId = activeMapRoomId || reg[0]?.id || ("MAP-" + (connectedCampaignRoom || "CAMPAIGN"));
        if (typeof saveSavedMapsRegistry === "function" && !reg.some((m) => m.id === targetId)) {
          reg.unshift({ id: targetId, name: "Battlemap", updatedAt: Date.now() });
          saveSavedMapsRegistry(reg);
        }
        openMapRoom(targetId);
      }
      if (typeof spawnMapTokenFromPreset === "function") {
        spawnMapTokenFromPreset({ name: cName, monogram: mono, size: 1, layer: "character", color: "#10b981" });
        showStatus(`Spawned ${cName} on Map!`, {
          actionLabel: "Open Map",
          duration: 4500,
          onAction: () => switchMainTab("tab-owlbear")
        });
      }
    }
    return;
  }
  if (e.target.classList.contains("companion-delete-btn")) {
    const idx = parseInt(e.target.dataset.index, 10);
    const removed = myCompanions.splice(idx, 1)[0];
    renderCompanions();
    saveSheet(false);
    if (removed) {
      showStatus(`Removed "${stripRichHtmlToPlainText(removed.name) || "Creature"}"`, {
        actionLabel: "Undo",
        duration: 5000,
        onAction: () => {
          myCompanions.splice(Math.min(idx, myCompanions.length), 0, removed);
          renderCompanions();
          saveSheet(false);
        }
      });
    }
    return;
  }

  // Turn Economy Reset
  if (e.target.id === "resetTurnEconomyBtn") {
    ["econ_action", "econ_bonus", "econ_reaction", "econ_move"].forEach((id) => {
      const cb = document.getElementById(id);
      if (cb) cb.checked = false;
    });
    saveSheet(true);
    showStatus("New Turn Started!");
    return;
  }

  // Pick Spell from Compendium
  const spellRow = e.target.closest(".spell-pick-row");
  if (spellRow) {
    const name = spellRow.dataset.name;
    const url = spellRow.dataset.url;
    const detail = allSpellsCache.find((s) => s.name.toLowerCase() === name.toLowerCase());

    const newSpell = {
      name: detail?.name || name,
      type: detail?.type || detail?.levelTag || "Cantrip",
      casting_time: detail?.casting_time || "1 Action",
      range: detail?.range || "30 ft",
      duration: detail?.duration || "Instantaneous",
      desc: detail?.desc || ""
    };
    myCharacterSpells.push(newSpell);

    saveSheet(false);
    renderMySpells();
    closeModal("spellModal");
    showStatus(`Added ${name}!`);

    if (url && (!detail || !detail.desc)) {
      fetchAPI("https://www.dnd5eapi.co" + url).then((fetched) => {
        if (fetched && fetched.desc && !newSpell.desc) {
          newSpell.desc = Array.isArray(fetched.desc) ? fetched.desc.join("\n\n") : (fetched.desc || "");
          if (fetched.casting_time) newSpell.casting_time = fetched.casting_time;
          if (fetched.range) newSpell.range = fetched.range;
          if (fetched.duration) newSpell.duration = fetched.duration;
          saveSheet(true);
          renderMySpells();
        }
      }).catch(() => {});
    }
    return;
  }

  // Pick Trait from Compendium
  const traitRow = e.target.closest(".trait-pick-row");
  if (traitRow) {
    const name = traitRow.dataset.name;
    const url = traitRow.dataset.url;
    const detail = allTraitsCache.find((t) => t.name.toLowerCase() === name.toLowerCase());

    const newTrait = {
      name: detail?.name || name,
      type: detail?.type || traitRow.dataset.type || "Feature",
      desc: detail?.desc || "",
      isExpanded: false
    };
    myCharacterTraits.push(newTrait);

    saveSheet(false);
    renderMyTraits();
    closeModal("traitModal");
    showStatus(`Added ${name}!`);

    if (url && (!detail || !detail.desc)) {
      fetchAPI("https://www.dnd5eapi.co" + url).then((fetched) => {
        if (fetched && fetched.desc && !newTrait.desc) {
          newTrait.desc = Array.isArray(fetched.desc) ? fetched.desc.join("\n\n") : (fetched.desc || "");
          saveSheet(true);
          renderMyTraits();
        }
      }).catch(() => {});
    }
    return;
  }

  // Auth Buttons
  if (e.target.id === "emailLoginBtn") {
    if (!auth) return setAuthError("Firebase is not initialized.");
    const email = document.getElementById("authEmail")?.value.trim();
    const pass = document.getElementById("authPassword")?.value;
    if (!email || !pass) return setAuthError("Please enter your email and password.");
    try {
      await auth.signInWithEmailAndPassword(email, pass);
      showStatus("Logged In!");
      document.getElementById("authModal")?.classList.remove("open");
    } catch (err) {
      setAuthError(err.message);
    }
    return;
  }

  if (e.target.id === "emailSignUpBtn") {
    if (!auth) return setAuthError("Firebase is not initialized.");
    const email = document.getElementById("authEmail")?.value.trim();
    const pass = document.getElementById("authPassword")?.value;
    if (!email || !pass) return setAuthError("Please enter an email and password.");
    try {
      await auth.createUserWithEmailAndPassword(email, pass);
      showStatus("Account Created!");
      document.getElementById("authModal")?.classList.remove("open");
    } catch (err) {
      setAuthError(err.message);
    }
    return;
  }

  if (e.target.id === "googleLoginBtn") {
    if (!auth) return setAuthError("Firebase is not initialized.");
    try {
      await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
      showStatus("Logged In!");
      document.getElementById("authModal")?.classList.remove("open");
    } catch (err) {
      setAuthError(err.message);
    }
    return;
  }

  if (e.target.id === "logoutBtn") {
    if (!auth) return;
    await auth.signOut();
    currentUser = null;
    showStatus("Signed Out");
    document.getElementById("authModal")?.classList.remove("open");
    return;
  }

  // Party Room Actions
  if (e.target.id === "joinCampaignBtn" || e.target.closest("#joinCampaignBtn")) {
    const input = document.getElementById("campaignRoomInput");
    if (input && input.value.trim()) {
      await joinCampaignRoom(input.value.trim());
    } else {
      showStatus("Please enter a room code (e.g. REALM-4200).", 3500);
    }
    return;
  }

  if (e.target.id === "leaveCampaignBtn" || e.target.closest("#leaveCampaignBtn")) {
    await leaveCampaignRoom();
    return;
  }

  if (e.target.id === "createCampaignBtn" || e.target.closest("#createCampaignBtn")) {
    await createNewCampaignRoom();
    return;
  }

  if (e.target.id === "copyRoomCodeBtn" || e.target.closest("#copyRoomCodeBtn") || e.target.id === "dmQuickCopyIconBtn" || e.target.closest("#dmQuickCopyIconBtn")) {
    const code = document.getElementById("dmActiveRoomCode")?.textContent?.trim();
    if (code && code !== "NONE") {
      navigator.clipboard.writeText(code).then(() => showStatus(`Room Code ${code} Copied!`));
    }
    return;
  }

  if (e.target.id === "copyPlayerRoomCodeBtn" || e.target.closest("#copyPlayerRoomCodeBtn")) {
    const code = connectedCampaignRoom;
    if (code) {
      navigator.clipboard.writeText(code).then(() => showStatus(`Room Code ${code} Copied!`));
    }
    return;
  }

  if (e.target.id === "dmRandomizeCodeBtn" || e.target.closest("#dmRandomizeCodeBtn")) {
    const prefixes = ["REALM", "VALOR", "QUEST", "HAVEN", "CODEX", "DRAGON", "FORGE", "MYTH", "NEXUS", "SHADOW"];
    const pre = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = Math.floor(1000 + Math.random() * 9000);
    const input = document.getElementById("dmRoomCodeInput");
    if (input) {
      input.value = `${pre}-${num}`;
      input.focus();
    }
    return;
  }

  if (e.target.id === "dmToggleCreateOtherBtn" || e.target.closest("#dmToggleCreateOtherBtn")) {
    const createCard = document.getElementById("dmCreateRoomCard");
    const toggleBtn = document.getElementById("dmToggleCreateOtherBtn");
    if (createCard) {
      const isVisible = isElVisible(createCard);
      createCard.style.display = isVisible ? "none" : "block";
      if (toggleBtn) {
        toggleBtn.textContent = isVisible ? "Host a different room" : "Hide room creator";
      }
      if (!isVisible) {
        createCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
    return;
  }

  const emptyCopyCode = e.target.closest(".dm-empty-copy-code-btn");
  if (emptyCopyCode) {
    const code = emptyCopyCode.dataset.room || activeDMRoomCode;
    if (code) {
      navigator.clipboard.writeText(code).then(() => showStatus(`Room Code ${code} Copied!`));
    }
    return;
  }

  const emptyCopyLink = e.target.closest(".dm-empty-copy-link-btn");
  if (emptyCopyLink) {
    const code = emptyCopyLink.dataset.room || activeDMRoomCode;
    if (code) {
      copyRoomInviteLink(code);
    }
    return;
  }

  if (e.target.id === "closeCampaignBtn" || e.target.closest("#closeCampaignBtn")) {
    await closeDMCampaignRoom();
    return;
  }

  const dmPlayerCard = e.target.closest(".dm-player-card");
  if (dmPlayerCard && activeDMRoomCode) {
    const memberId = dmPlayerCard.dataset.memberId;
    if (memberId) openInspectModal(memberId);
    return;
  }

  if (e.target.id === "inspectKickBtn") {
    if (currentInspectedMemberId) {
      await kickPlayerFromRoom(currentInspectedMemberId);
    }
    return;
  }

  // Avatar Click
  if (e.target.id === "avatarFrame" || e.target.closest("#avatarFrame")) {
    document.getElementById("avatarFileInput")?.click();
    return;
  }

  // Quick Inline HP Steppers (-1 / +1)
  if (e.target.id === "quickHpMinusBtn") {
    applyQuickHpStep(-1);
    return;
  }
  if (e.target.id === "quickHpPlusBtn") {
    applyQuickHpStep(1);
    return;
  }

  // HP Calculator Modal Actions
  if (
    e.target.id === "openHpModalBtn" ||
    e.target.closest("#openHpModalBtn") ||
    e.target.id === "hpTitleClick" ||
    e.target.closest("#hpTitleClick") ||
    e.target.id === "heroHealthStrip" ||
    e.target.closest("#heroHealthStrip") ||
    e.target.classList.contains("hp-corner-btn") ||
    e.target.closest(".hp-corner-btn")
  ) {
    const amtInput = document.getElementById("hpModalAmount");
    if (amtInput) amtInput.value = "";
    document.getElementById("hpModal")?.classList.add("open");
    setTimeout(() => amtInput?.focus(), 50);
    return;
  }

  const hpPresetBtn = e.target.closest(".hp-preset-btn");
  if (hpPresetBtn) {
    const addVal = parseInt(hpPresetBtn.dataset.val, 10) || 0;
    const amtInput = document.getElementById("hpModalAmount");
    if (amtInput) {
      const cur = parseInt(amtInput.value, 10) || 0;
      amtInput.value = cur + addVal;
    }
    return;
  }

  if (e.target.id === "hpApplyDamageBtn") {
    applyHpAdjustment("damage");
    return;
  }
  if (e.target.id === "hpApplyHealBtn") {
    applyHpAdjustment("heal");
    return;
  }
  if (e.target.id === "hpApplyTempBtn") {
    applyHpAdjustment("temp");
    return;
  }

  // Rest Actions
  if (e.target.id === "shortRestBtn" || e.target.closest("#shortRestBtn")) {
    applyShortRest();
    return;
  }
  if (e.target.id === "longRestBtn" || e.target.closest("#longRestBtn")) {
    applyLongRest();
    return;
  }

  // Pact Magic Slot Pip Click
  if (e.target.classList.contains("pact-slot-pip")) {
    const pipIdx = parseInt(e.target.dataset.pactPipIdx, 10);
    const curEl = document.getElementById("pactSlotsCur");
    if (curEl) {
      let curVal = parseInt(curEl.value, 10) || 0;
      curVal = e.target.classList.contains("active") ? Math.max(0, pipIdx) : Math.max(curVal, pipIdx + 1);
      curEl.value = curVal;
      updatePactSlotPips();
      saveSheet(true);
    }
    return;
  }

  // Spell Slot Pip Click
  if (e.target.classList.contains("slot-pip")) {
    const lvl = parseInt(e.target.dataset.slotLvl, 10);
    const pipIdx = parseInt(e.target.dataset.pipIdx, 10);
    const curEl = document.getElementById(`slot${lvl}_cur`);
    if (curEl) {
      let curVal = parseInt(curEl.value, 10) || 0;
      if (e.target.classList.contains("active")) {
        curVal = Math.max(0, pipIdx);
      } else {
        curVal = Math.max(curVal, pipIdx + 1);
      }
      curEl.value = curVal;
      updateSlotPips(lvl);
      saveSheet(true);
    }
    return;
  }

  // Spell Concentration / Ritual Tag Toggle & 1-Click Cast Popover
  const spellTagBtn = e.target.closest(".spell-tag-chip");
  if (spellTagBtn) {
    const idx = parseInt(spellTagBtn.dataset.index, 10);
    const prop = spellTagBtn.dataset.spellTag;
    const sp = myCharacterSpells[idx];
    if (sp && (prop === "concentration" || prop === "ritual")) {
      const current = prop === "concentration" ? spellIsConcentration(sp) : spellIsRitual(sp);
      sp[prop] = !current;
      renderMySpells();
      saveSheet(true);
    }
    return;
  }

  const spellCastBtn = e.target.closest(".spell-cast-btn");
  if (spellCastBtn) {
    e.stopPropagation();
    const idx = parseInt(spellCastBtn.dataset.index, 10);
    openCastSpellPopover(idx, spellCastBtn);
    return;
  }

  if (e.target.id === "closeCastPopoverBtn" || e.target.id === "castConcCancelBtn") {
    closeCastSpellPopover();
    return;
  }

  const castOptBtn = e.target.closest(".cast-slot-option[data-cast-mode]");
  if (castOptBtn && castPopoverState) {
    executeSpellCast(castPopoverState.spellIdx, castOptBtn.dataset.castMode, parseInt(castOptBtn.dataset.castLvl, 10) || 0, false);
    return;
  }

  if (e.target.id === "castConcConfirmBtn" && castPopoverState) {
    executeSpellCast(castPopoverState.spellIdx, e.target.dataset.castMode, parseInt(e.target.dataset.castLvl, 10) || 0, true);
    return;
  }

  if (!e.target.closest("#castSpellPopover") && !document.getElementById("castSpellPopover")?.hidden) {
    closeCastSpellPopover();
  }

  // Feature / Trait Charge Counters
  if (e.target.classList.contains("trait-track-uses-btn")) {
    const idx = parseInt(e.target.dataset.index, 10);
    if (myCharacterTraits[idx]) {
      myCharacterTraits[idx].maxUses = 1;
      myCharacterTraits[idx].curUses = 1;
      myCharacterTraits[idx].restType = "long";
      renderMyTraits();
      saveSheet(true);
    }
    return;
  }

  if (e.target.classList.contains("trait-use-step")) {
    const idx = parseInt(e.target.dataset.index, 10);
    const delta = parseInt(e.target.dataset.delta, 10) || 0;
    const t = myCharacterTraits[idx];
    if (t && (parseInt(t.maxUses, 10) || 0) > 0) {
      const maxU = parseInt(t.maxUses, 10);
      const curU = parseInt(t.curUses ?? maxU, 10) || 0;
      t.curUses = Math.min(maxU, Math.max(0, curU + delta));
      renderMyTraits();
      saveSheet(true);
    }
    return;
  }

  // Confirmation Action Modal Controls
  if (e.target.id === "closeConfirmActionModal" || e.target.id === "confirmActionCancelBtn") {
    closeModal("confirmActionModal");
    const cancelCb = activeConfirmCancelCallback;
    activeConfirmCallback = null;
    activeConfirmCancelCallback = null;
    if (typeof cancelCb === "function") cancelCb();
    return;
  }
  if (e.target.id === "confirmActionAcceptBtn") {
    const cb = activeConfirmCallback;
    const dynInput = document.getElementById("confirmActionDynamicInput");
    const dynSelect = document.getElementById("confirmActionDynamicSelect");
    const val = dynInput ? dynInput.value : (dynSelect ? dynSelect.value : true);
    closeModal("confirmActionModal");
    activeConfirmCallback = null;
    activeConfirmCancelCallback = null;
    if (typeof cb === "function") cb(val);
    return;
  }

  // Blur Toggle
  const blurBtn = e.target.closest(".blur-toggle-btn");
  if (blurBtn) {
    e.preventDefault();
    e.stopPropagation();
    const wrapper = blurBtn.closest("[data-blur-id]");
    if (wrapper) {
      wrapper.classList.toggle("blurred");
      const blurId = wrapper.dataset.blurId;
      if (wrapper.classList.contains("blurred")) {
        if (!myBlurredPills.includes(blurId)) myBlurredPills.push(blurId);
        wrapper.querySelectorAll(".dropdown-menu").forEach((d) => d.classList.remove("open"));
        const activeTarget = wrapper.querySelector('[data-rich-editor="true"]:focus, input:focus');
        if (activeTarget) activeTarget.blur();
        if (typeof hideRichTextToolbar === "function") hideRichTextToolbar();
      } else {
        myBlurredPills = myBlurredPills.filter((id) => id !== blurId);
      }
      saveSheet(true);
    }
    return;
  }

  // Close dropdowns when clicking outside
  if (!e.target.closest(".dropdown-pill-wrapper")) {
    document.querySelectorAll(".dropdown-menu").forEach((d) => d.classList.remove("open"));
    document.getElementById("charClass")?.setAttribute("aria-expanded", "false");
    document.getElementById("charRace")?.setAttribute("aria-expanded", "false");
  }

  if (e.target.id === "levelUpReadyBadge" || e.target.id === "openLevelUpModalBtn") {
    openLevelUpModal();
    return;
  }

  // Rest Modal & Level-Up Wizard Controls
  if (e.target.id === "restTabShortBtn") {
    switchRestModalMode("short");
    return;
  }
  if (e.target.id === "restTabLongBtn") {
    switchRestModalMode("long");
    return;
  }
  if (e.target.id === "closeRestModal" || e.target.id === "cancelShortRestBtn" || e.target.id === "cancelLongRestBtn") {
    closeModal("restModal");
    return;
  }
  if (e.target.id === "shortRestRollOneHdBtn") {
    rollHitDieInRestModal(false);
    return;
  }
  if (e.target.id === "shortRestSpendAllBtn") {
    rollHitDieInRestModal(true);
    return;
  }
  const arcaneSlotBtn = e.target.closest(".rest-arcane-slot-btn");
  if (arcaneSlotBtn) {
    const lvl = parseInt(arcaneSlotBtn.dataset.arcaneLvl, 10);
    const budget = getArcaneRecoveryBudget() || Math.max(1, Math.ceil((parseInt(document.getElementById("charLevel")?.value, 10) || 1) / 2));
    const used = getArcaneSelectedCost();
    const sMax = parseInt(document.getElementById(`slot${lvl}_max`)?.value, 10) || 0;
    const sCur = parseInt(document.getElementById(`slot${lvl}_cur`)?.value, 10) || 0;
    const curPick = restModalState.arcaneSelected[lvl] || 0;
    if (sCur + curPick < sMax && used + lvl <= budget) {
      restModalState.arcaneSelected[lvl] = curPick + 1;
    } else if (curPick > 0) {
      restModalState.arcaneSelected[lvl] = 0;
    }
    renderRestModalContent();
    return;
  }
  if (e.target.id === "confirmShortRestBtn") {
    executeShortRest();
    return;
  }
  if (e.target.id === "confirmLongRestBtn") {
    executeLongRest();
    return;
  }
  if (e.target.id === "closeLevelUpModal" || e.target.id === "cancelLevelUpBtn") {
    closeModal("levelUpModal");
    return;
  }
  const selTrackBtn = e.target.closest(".lvlup-select-track-btn");
  if (selTrackBtn && levelUpDraft) {
    levelUpDraft.advancingIndex = parseInt(selTrackBtn.dataset.trackIdx, 10) || 0;
    const tr = levelUpDraft.tracks[levelUpDraft.advancingIndex];
    const conMod = getModifier((parseInt(document.getElementById("attr_con")?.value, 10) || 10) + (levelUpDraft.asiAdds.con || 0));
    if (tr) levelUpDraft.hpGain = getFixedAvgHpGain(tr.hitDie, conMod);
    renderLevelUpModal();
    fetchUnlockedFeaturesForDraft();
    return;
  }
  if (e.target.id === "lvlUpAddClassBtn" && levelUpDraft) {
    const clsName = document.getElementById("lvlUpMulticlassSelect")?.value;
    if (clsName) {
      const existingIdx = levelUpDraft.tracks.findIndex((t) => t.className.toLowerCase() === clsName.toLowerCase());
      if (existingIdx !== -1) {
        levelUpDraft.advancingIndex = existingIdx;
      } else {
        const hitDie = parseInt(DND_CLASS_DEFAULTS[clsName]?.hitDie, 10) || 8;
        levelUpDraft.tracks.push({ className: clsName, subclass: "", hitDie, level: 0 });
        levelUpDraft.advancingIndex = levelUpDraft.tracks.length - 1;
      }
      const tr = levelUpDraft.tracks[levelUpDraft.advancingIndex];
      const conMod = getModifier((parseInt(document.getElementById("attr_con")?.value, 10) || 10) + (levelUpDraft.asiAdds.con || 0));
      levelUpDraft.hpGain = getFixedAvgHpGain(tr.hitDie, conMod);
      renderLevelUpModal();
      fetchUnlockedFeaturesForDraft();
    }
    return;
  }
  if (e.target.id === "lvlUpTakeAvgBtn" && levelUpDraft) {
    const tr = levelUpDraft.tracks[levelUpDraft.advancingIndex];
    const conMod = getModifier((parseInt(document.getElementById("attr_con")?.value, 10) || 10) + (levelUpDraft.asiAdds.con || 0));
    if (tr) levelUpDraft.hpGain = getFixedAvgHpGain(tr.hitDie, conMod);
    renderLevelUpModal();
    return;
  }
  if (e.target.id === "lvlUpRollHpBtn" && levelUpDraft) {
    const tr = levelUpDraft.tracks[levelUpDraft.advancingIndex];
    const conMod = getModifier((parseInt(document.getElementById("attr_con")?.value, 10) || 10) + (levelUpDraft.asiAdds.con || 0));
    if (tr) {
      const roll = Math.floor(Math.random() * tr.hitDie) + 1;
      levelUpDraft.hpGain = Math.max(1, roll + conMod);
      addDiceHistory(`Level-Up HP (${tr.className} d${tr.hitDie}${formatSigned(conMod)})`, levelUpDraft.hpGain);
      renderLevelUpModal();
    }
    return;
  }
  const asiBtn = e.target.closest(".lvlup-asi-step");
  if (asiBtn && levelUpDraft) {
    const stat = asiBtn.dataset.stat;
    const delta = parseInt(asiBtn.dataset.delta, 10) || 0;
    const curAdd = levelUpDraft.asiAdds[stat] || 0;
    const used = Object.values(levelUpDraft.asiAdds).reduce((s, n) => s + n, 0);
    const base = parseInt(document.getElementById(`attr_${stat}`)?.value, 10) || 10;
    if (delta > 0 && used < 2 && base + curAdd < 20) {
      levelUpDraft.asiAdds[stat] = curAdd + 1;
    } else if (delta < 0 && curAdd > 0) {
      levelUpDraft.asiAdds[stat] = curAdd - 1;
    }
    renderLevelUpModal();
    return;
  }
  if (e.target.id === "lvlUpOpenFeatCompendiumBtn") {
    closeModal("levelUpModal");
    openTraitModal();
    const search = document.getElementById("traitSearchInput");
    if (search) {
      search.value = "Feat";
      filterAndRenderTraits("Feat");
    }
    return;
  }
  const addFeatBtn = e.target.closest(".lvlup-add-feature-btn");
  if (addFeatBtn) {
    const fname = addFeatBtn.dataset.featName;
    const ftype = addFeatBtn.dataset.featType || "Class Feature";
    const furl = addFeatBtn.dataset.featUrl || "";
    const detail = (allTraitsCache || BUILTIN_TRAITS).find((t) => t.name.toLowerCase() === fname.toLowerCase());
    const newTrait = {
      name: fname,
      type: ftype,
      desc: detail?.desc || "",
      maxUses: detail?.maxUses || 0,
      curUses: detail?.maxUses || 0,
      restType: detail?.restType || "long",
      isExpanded: false
    };
    myCharacterTraits.push(newTrait);
    saveSheet(true);
    renderMyTraits();
    renderUnlockedFeaturesList();
    showStatus(`Added ${fname} to Features!`);
    if (furl && !newTrait.desc) {
      fetchAPI("https://www.dnd5eapi.co" + furl).then((fetched) => {
        if (fetched && fetched.desc && !newTrait.desc) {
          newTrait.desc = Array.isArray(fetched.desc) ? fetched.desc.join("\n\n") : (fetched.desc || "");
          saveSheet(true);
          renderMyTraits();
        }
      }).catch(() => {});
    }
    return;
  }
  if (e.target.id === "confirmLevelUpBtn") {
    confirmLevelUp();
    return;
  }

  if (e.target.classList.contains("select-class-item")) {
    const className = e.target.dataset.name;
    const classInput = document.getElementById("charClass");
    if (classInput && className) {
      setFieldInputValue(classInput, className);
      applyClassDefaultsFromSelection(className);
      saveSheet(false);
    }
    document.getElementById("classDropdown")?.classList.remove("open");
    classInput?.setAttribute("aria-expanded", "false");
    return;
  }

  if (e.target.classList.contains("select-subclass-item")) {
    const subName = e.target.dataset.name;
    const parentClass = e.target.dataset.class || "";
    const subInput = document.getElementById("charSubclass");
    if (subInput && subName) {
      setFieldInputValue(subInput, subName);
      const classInput = document.getElementById("charClass");
      let activeClass = getPlainTextFieldValue(classInput);
      if (parentClass && classInput && !activeClass) {
        setFieldInputValue(classInput, parentClass);
        applyClassDefaultsFromSelection(parentClass);
        activeClass = parentClass;
      }
      if (Array.isArray(myClassLevels) && myClassLevels.length === 1) {
        myClassLevels[0].subclass = subName;
      }
      const subDef = typeof getSubclassDefinition === "function" ? getSubclassDefinition(activeClass, subName) : null;
      const spellAbilEl = document.getElementById("spellAbility");
      if (subDef?.spellAbility && spellAbilEl && !getPlainTextFieldValue(spellAbilEl)) {
        setFieldInputValue(spellAbilEl, subDef.spellAbility);
      }
      recalculateAll();
      saveSheet(false);
    }
    document.getElementById("subclassDropdown")?.classList.remove("open");
    subInput?.setAttribute("aria-expanded", "false");
    return;
  }

  if (e.target.classList.contains("select-race-item")) {
    const raceName = e.target.dataset.name;
    const raceInput = document.getElementById("charRace");
    if (raceInput && raceName) {
      setFieldInputValue(raceInput, raceName);
      applyRaceDefaultsFromSelection(raceName);
      saveSheet(false);
    }
    document.getElementById("raceDropdown")?.classList.remove("open");
    raceInput?.setAttribute("aria-expanded", "false");
    return;
  }

  // Conditions Chips & Clear All
  if (e.target.id === "clearConditionsBtn") {
    myActiveConditions = [];
    renderConditionChips();
    refreshConditionEffects();
    closeConditionExplainer();
    saveSheet(false);
    showStatus("All Conditions Cleared");
    return;
  }

  if (e.target.classList.contains("cond-chip")) {
    const cond = e.target.dataset.cond;
    const wasActive = myActiveConditions.includes(cond);
    if (wasActive) {
      myActiveConditions = myActiveConditions.filter((c) => c !== cond);
      e.target.classList.remove("active");
    } else {
      myActiveConditions.push(cond);
      e.target.classList.add("active");
    }
    refreshConditionEffects();
    if (!wasActive) {
      checkConditionAutoBreakConcentration(cond);
    }
    if (wasActive) {
      closeConditionExplainer();
    } else {
      openConditionExplainer(cond);
    }
    saveSheet(true);
    return;
  }

  // Condition Explainer Controls
  if (e.target.id === "condExplainerCloseBtn") {
    closeConditionExplainer();
    return;
  }
  if (e.target.id === "condExplainerToggleBtn") {
    toggleConditionFromExplainer();
    return;
  }

  // Discord Statblock Exporter Modal Trigger & Formatting Tabs
  if (e.target.id === "discordExportBtn" || e.target.closest("#discordExportBtn")) {
    openDiscordExportModal();
    return;
  }
  const discordTab = e.target.closest(".discord-format-tabs .sub-tab");
  if (discordTab && discordTab.dataset.format) {
    document.querySelectorAll(".discord-format-tabs .sub-tab").forEach((t) => t.classList.remove("active"));
    discordTab.classList.add("active");
    activeDiscordFormat = discordTab.dataset.format;
    renderDiscordExport();
    return;
  }
  if (e.target.id === "copyDiscordStatblockBtn") {
    const textEl = document.getElementById("discordStatblockText");
    if (textEl) {
      navigator.clipboard.writeText(textEl.value).then(() => {
        showStatus("Copied Discord Statblock to clipboard!");
      }).catch(() => {
        textEl.select();
        document.execCommand("copy");
        showStatus("Copied to clipboard!");
      });
    }
    return;
  }

  // Master Admin Panel Trigger Controls
  if (e.target.id === "topNavAdminBtn" || e.target.closest("#topNavAdminBtn") || e.target.id === "openAdminFromAuthModalBtn" || e.target.closest("#openAdminFromAuthModalBtn")) {
    openAdminModal();
    return;
  }
  if (e.target.id === "closeAdminModal" || e.target.closest("#closeAdminModal")) {
    closeAdminModal();
    return;
  }
  const adminTabBtn = e.target.closest(".admin-tab-btn");
  if (adminTabBtn && adminTabBtn.dataset.tab) {
    switchAdminTab(adminTabBtn.dataset.tab);
    return;
  }
  const adminInspectBtn = e.target.closest(".admin-inspect-room-btn");
  if (adminInspectBtn && adminInspectBtn.dataset.room) {
    inspectAdminRoom(adminInspectBtn.dataset.room);
    return;
  }
  const adminOpenChatBtn = e.target.closest(".admin-open-chat-room-btn");
  if (adminOpenChatBtn && adminOpenChatBtn.dataset.room) {
    const roomCode = adminOpenChatBtn.dataset.room.trim().toUpperCase();
    isJoinedViaAdminPanel = true;
    try { sessionStorage.setItem("admin_joined_room_" + roomCode, "true"); } catch (err) {}
    closeAdminModal();
    switchAdminChatRoom(roomCode);
    toggleFloatingPartyChat(true);
    showStatus(`Admin: Opened party chat for "${roomCode}"`);
    return;
  }
  if (e.target.id === "adminModalOpenPartyChatBtn" || e.target.closest("#adminModalOpenPartyChatBtn")) {
    isJoinedViaAdminPanel = true;
    closeModal("partyModal");
    openAdminChatWithoutRoom();
    return;
  }
  if (e.target.id === "adminQuickSwitchCampaignPill" || e.target.closest("#adminQuickSwitchCampaignPill")) {
    const select = document.getElementById("adminChatCampaignSelect");
    if (select) {
      select.focus();
      if (typeof select.showPicker === "function") {
        try { select.showPicker(); } catch (err) {}
      }
    }
    return;
  }
  const adminJoinBtn = e.target.closest(".admin-join-room-btn");
  if (adminJoinBtn && adminJoinBtn.dataset.room) {
    const roomCode = adminJoinBtn.dataset.room.trim().toUpperCase();
    isJoinedViaAdminPanel = true;
    try { sessionStorage.setItem("admin_joined_room_" + roomCode, "true"); } catch (err) {}
    closeAdminModal();
    switchAdminChatRoom(roomCode);
    toggleFloatingPartyChat(true);
    showStatus(`Admin: Opened party chat for "${roomCode}"`);
    return;
  }
  const adminDeleteBtn = e.target.closest(".admin-delete-room-btn");
  if (adminDeleteBtn && adminDeleteBtn.dataset.room) {
    e.preventDefault();
    e.stopPropagation();
    deleteAdminRoom(adminDeleteBtn.dataset.room);
    return;
  }
  if (e.target.id === "globalNoticeCloseBtn" || e.target.closest("#globalNoticeCloseBtn")) {
    dismissGlobalSiteNotice(true);
    return;
  }
  if (e.target.id === "adminClearTopNoticeBtn" || e.target.closest("#adminClearTopNoticeBtn")) {
    clearActiveTopNoticeBanner();
    return;
  }
  const adminPresetBtn = e.target.closest(".admin-preset-time-btn");
  if (adminPresetBtn && adminPresetBtn.dataset.preset) {
    const preset = adminPresetBtn.dataset.preset;
    let msToAdd = 15000;
    if (preset === "15s") msToAdd = 15000;
    else if (preset === "5m") msToAdd = 5 * 60 * 1000;
    else if (preset === "15m") msToAdd = 15 * 60 * 1000;
    else if (preset === "1h") msToAdd = 60 * 60 * 1000;
    else if (preset === "24h") msToAdd = 24 * 60 * 60 * 1000;

    const targetDate = new Date(Date.now() + msToAdd);
    const endInput = document.getElementById("adminNoticeEndTime");
    if (endInput) {
      endInput.value = formatDateTimeLocal(targetDate);
    }
    return;
  }
  if (e.target.id === "adminCloseDrawerBtn" || e.target.closest("#adminCloseDrawerBtn")) {
    const drawer = document.getElementById("adminRoomDetailDrawer");
    if (drawer) drawer.style.display = "none";
    document.querySelectorAll(".admin-room-item").forEach(item => item.classList.remove("is-inspecting"));
    return;
  }
  if (e.target.id === "adminFetchRoomsBtn" || e.target.id === "adminQuickScanRoomsBtn") {
    switchAdminTab("adminTabCampaigns");
    loadAdminCampaigns();
    return;
  }
  if (e.target.id === "adminRefreshStatsBtn" || e.target.id === "adminRefreshUsersBtn") {
    loadAdminOverview();
    startAdminPresenceListener();
    showStatus("Refreshed live user presence!");
    return;
  }
  const presenceFilterBtn = e.target.closest("[data-presence-filter]");
  if (presenceFilterBtn) {
    document.querySelectorAll("[data-presence-filter]").forEach((b) => b.classList.remove("active"));
    presenceFilterBtn.classList.add("active");
    activePresenceFilter = presenceFilterBtn.dataset.presenceFilter || "all";
    renderAdminPresenceUI();
    return;
  }
  if (e.target.id === "adminQuickExportDumpBtn" || e.target.id === "adminFullDumpBtn") {
    exportMasterJsonDump();
    return;
  }
  if (e.target.id === "adminPingBtn") {
    benchmarkFirestoreLatency();
    return;
  }
  const removeEmailBtn = e.target.closest(".admin-remove-email-btn");
  if (removeEmailBtn && removeEmailBtn.dataset.email) {
    removeAdditionalAdminEmail(removeEmailBtn.dataset.email);
    return;
  }
  if (e.target.id === "adminAddEmailBtn") {
    const input = document.getElementById("adminNewEmailInput");
    if (input) {
      addAdditionalAdminEmail(input.value);
      input.value = "";
    }
    return;
  }

  // Live Party Chat Controls
  if (e.target.id === "bottomLeftPartyChatBtn" || e.target.closest("#bottomLeftPartyChatBtn") || e.target.id === "dockChatToggleBtn" || e.target.closest("#dockChatToggleBtn")) {
    toggleFloatingPartyChat();
    return;
  }
  if (e.target.id === "floatingChatCloseBtn" || e.target.closest("#floatingChatCloseBtn")) {
    toggleFloatingPartyChat(false);
    return;
  }
  if (e.target.id === "floatingChatExpandBtn" || e.target.closest("#floatingChatExpandBtn")) {
    toggleFloatingChatExpanded();
    return;
  }
  if (e.target.id === "chatCreateChannelBtn" || e.target.closest("#chatCreateChannelBtn")) {
    openCreateChannelModal();
    return;
  }
  if (e.target.id === "closeCreateChatModalBtn" || e.target.closest("#closeCreateChatModalBtn") || e.target.id === "cancelCreateChatBtn" || e.target.closest("#cancelCreateChatBtn")) {
    closeCreateChannelModal();
    return;
  }
  if (e.target.id === "confirmCreateChatBtn" || e.target.closest("#confirmCreateChatBtn")) {
    confirmCreateChannel();
    return;
  }
  const clickedChanPill = e.target.closest(".chat-chan-pill");
  if (clickedChanPill && clickedChanPill.dataset.chanId) {
    switchPartyChannel(clickedChanPill.dataset.chanId);
    return;
  }
  if (e.target.id === "floatingChatShareRollBtn" || e.target.id === "partyModalShareRollBtn") {
    shareLastRollToPartyChat();
    return;
  }

  // Party Handouts System Controls
  if (e.target.id === "handoutsConnectPartyBtn" || e.target.closest("#handoutsConnectPartyBtn")) {
    openPartyModal();
    return;
  }
  if (e.target.id === "createHandoutBtn") {
    const activeRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
    if (!activeRoom) {
      showStatus("Please join or host a party before creating party handouts.");
      openPartyModal();
      return;
    }
    openHandoutEditor();
    return;
  }
  if (e.target.id === "dmQuickHandoutBtn" || e.target.id === "dockDmHandoutBtn" || e.target.closest("#dockDmHandoutBtn")) {
    const activeRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
    if (!activeRoom) {
      showStatus("Please join or host a party before creating party handouts.");
      openPartyModal();
      return;
    }
    closeModal("partyModal");
    openHandoutEditor();
    return;
  }
  const handoutFilterChip = e.target.closest(".handout-filter-chip");
  if (handoutFilterChip && handoutFilterChip.dataset.filter) {
    document.querySelectorAll(".handout-filter-chip").forEach((c) => c.classList.remove("active"));
    handoutFilterChip.classList.add("active");
    activeHandoutFilter = handoutFilterChip.dataset.filter;
    renderHandoutsGrid();
    return;
  }
  const claimWeaponBtn = e.target.closest(".claim-weapon-btn");
  if (claimWeaponBtn && claimWeaponBtn.dataset.id) {
    claimHandoutWeapon(claimWeaponBtn.dataset.id);
    return;
  }
  const claimItemBtn = e.target.closest(".claim-item-btn");
  if (claimItemBtn && claimItemBtn.dataset.id) {
    claimHandoutItem(claimItemBtn.dataset.id, 1);
    return;
  }
  const claimCoinsBtn = e.target.closest(".claim-coins-btn");
  if (claimCoinsBtn && claimCoinsBtn.dataset.id) {
    claimHandoutCoins(claimCoinsBtn.dataset.id);
    return;
  }
  if (e.target.id === "parchmentClaimBtn") {
    const id = e.target.dataset.id;
    const type = e.target.dataset.type;
    if (type === "weapon") claimHandoutWeapon(id);
    else if (type === "item") claimHandoutItem(id, 1);
    else if (type === "coin") claimHandoutCoins(id);
    return;
  }
  const openHandoutBtn = e.target.closest(".open-handout-btn");
  if (openHandoutBtn && openHandoutBtn.dataset.id) {
    openHandoutViewer(openHandoutBtn.dataset.id);
    return;
  }
  const deleteHandoutBtn = e.target.closest(".delete-handout-btn");
  if (deleteHandoutBtn && deleteHandoutBtn.dataset.id) {
    deleteHandout(deleteHandoutBtn.dataset.id);
    return;
  }
  const openSharedBtn = e.target.closest(".open-shared-handout-btn");
  if (openSharedBtn && openSharedBtn.dataset.handoutId) {
    openHandoutViewer(openSharedBtn.dataset.handoutId);
    return;
  }
  if (e.target.id === "editCurrentHandoutBtn") {
    const id = e.target.dataset.id;
    openHandoutEditor(id);
    return;
  }
  if (e.target.id === "shareCurrentHandoutBtn") {
    const id = e.target.dataset.id;
    shareHandoutToParty(id);
    return;
  }
  if (e.target.id === "copyHandoutTextBtn") {
    const text = document.getElementById("parchmentContent")?.textContent || "";
    navigator.clipboard.writeText(text).then(() => {
      showStatus("Copied handout text to clipboard!");
    });
    return;
  }
  // Category visual nav tab click
  const catBtn = e.target.closest(".handout-cat-btn");
  if (catBtn && catBtn.dataset.type) {
    const typeSelect = document.getElementById("handoutFormType");
    if (typeSelect) {
      typeSelect.value = catBtn.dataset.type;
      updateHandoutFormVisibility();
    }
    return;
  }

  // Quick preset template chip click
  const presetChip = e.target.closest(".handout-preset-chip");
  if (presetChip && presetChip.dataset.presetIndex !== undefined) {
    const pIdx = parseInt(presetChip.dataset.presetIndex, 10);
    applyLootPreset(pIdx);
    return;
  }

  // Recipient chip click
  const recipChip = e.target.closest(".recipient-chip");
  if (recipChip) {
    document.querySelectorAll(".recipient-chip").forEach((c) => c.classList.remove("active"));
    recipChip.classList.add("active");
    const rVal = recipChip.dataset.recipient || "all";
    const sel = document.getElementById("handoutFormRecipient");
    if (sel) {
      sel.value = rVal;
    }
    return;
  }

  // Coin quick add buttons
  const coinQuickBtn = e.target.closest(".coin-quick-btn");
  if (coinQuickBtn && coinQuickBtn.dataset.addGp) {
    const add = parseInt(coinQuickBtn.dataset.addGp, 10) || 0;
    const gpInput = document.getElementById("handoutCoinGP");
    if (gpInput) {
      gpInput.value = (parseInt(gpInput.value, 10) || 0) + add;
      updateHandoutCoinSplit();
    }
    return;
  }

  if (e.target.id === "clearHandoutCoinsBtn") {
    ["handoutCoinCP", "handoutCoinSP", "handoutCoinEP", "handoutCoinGP", "handoutCoinPP"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = 0;
    });
    updateHandoutCoinSplit();
    return;
  }

  if (e.target.id === "handoutGiftFromSheetBtn") {
    openHandoutGiftPicker();
    return;
  }

  if (e.target.id === "saveDraftHandoutBtn") {
    saveHandoutFromForm(true);
    return;
  }

  if (e.target.id === "cancelHandoutEditBtn") {
    closeModal("handoutModal");
    return;
  }
  if (e.target.id === "saveHandoutBtn") {
    saveHandoutFromForm(false);
    return;
  }

  // Floating D20 Dice Roller Toggle
  if (e.target.id === "floatingD20RollerBtn" || e.target.closest("#floatingD20RollerBtn")) {
    toggleDiceRoller();
    return;
  }

  // Close Dice Station Button
  if (e.target.id === "closeDiceStationBtn" || e.target.closest("#closeDiceStationBtn")) {
    toggleDiceRoller(false);
    return;
  }

  // Dice Mode Toggle (ADV / NORM / DIS)
  const modeBtn = e.target.closest(".dice-mode-btn");
  if (modeBtn) {
    setManualDiceMode(modeBtn.dataset.mode || "norm");
    return;
  }

  // Clear Dice History & Mute / Re-roll / Share
  if (e.target.id === "clearDiceHistoryBtn") {
    diceRollHistory = [];
    saveDiceHistoryForChar();
    renderDiceHistory();
    return;
  }

  const muteBtnHit = e.target.closest("#diceMuteBtn");
  if (muteBtnHit) {
    const nextMuted = !isAudioMuted();
    localStorage.setItem(SOUND_MUTED_KEY, nextMuted ? "true" : "false");
    muteBtnHit.innerHTML = getAudioToggleSvg(nextMuted);
    muteBtnHit.title = nextMuted ? "Sound effects muted (click to unmute)" : "Mute / Unmute dice & rest audio";
    showStatus(nextMuted ? "Sound Effects Muted" : "Sound Effects Enabled");
    return;
  }

  if (e.target.classList.contains("dice-hist-reroll-btn")) {
    const idx = parseInt(e.target.dataset.histIdx, 10);
    const entry = diceRollHistory[idx];
    if (entry && entry.formula) {
      rollCustomFormula(entry.formula, entry.label || "");
    }
    return;
  }

  if (e.target.classList.contains("dice-hist-share-btn")) {
    const idx = parseInt(e.target.dataset.histIdx, 10);
    const entry = diceRollHistory[idx];
    if (entry) {
      const chatRoom = typeof getActiveChatRoomCode === "function" ? getActiveChatRoomCode() : "";
      if (!chatRoom || typeof sendPartyChatMessage !== "function") {
        showStatus("Connect to a Party Room first to share rolls to chat.");
      } else {
        sendPartyChatMessage(`🎲 rolled ${entry.desc} → **${entry.total}**`, "roll")
          .then(() => showStatus("Shared roll to Party Chat!"))
          .catch(() => {});
      }
    }
    return;
  }

  // Roll Custom Formula Button
  if (e.target.id === "rollFormulaBtn") {
    const input = document.getElementById("customDiceFormulaInput");
    if (input && input.value.trim()) {
      rollCustomFormula(input.value.trim());
    }
    return;
  }

  // Roll Initiative Orb
  if (e.target.id === "rollInitiativeOrb" || e.target.closest("#rollInitiativeOrb")) {
    if (e.target.id === "initBonusMod") return;
    const bonus = parseInt(document.getElementById("initiativeDisplay")?.textContent, 10) || 0;
    applyConditionRollMode("check");
    const initRes = performD20Roll(bonus, "Initiative");
    window._latestInitiativeRoll = initRes.total;
    if (typeof syncInitiativeToMapAndRoom === "function") syncInitiativeToMapAndRoom(initRes.total);
    return;
  }

  // Roll Death Save Button
  if (e.target.id === "rollDeathSaveBtn") {
    applyConditionRollMode("save");
    const { chosen } = performD20Roll(0, "Death Save");
    const succEl = document.getElementById("deathSucc");
    const failEl = document.getElementById("deathFail");
    if (chosen === 20) {
      const curHpEl = document.getElementById("curHp");
      if (curHpEl && parseInt(curHpEl.value, 10) <= 0) curHpEl.value = 1;
      if (succEl) succEl.value = 0;
      if (failEl) failEl.value = 0;
      showStatus("NATURAL 20! You regain 1 HP!");
    } else if (chosen === 1) {
      if (failEl) failEl.value = Math.min(3, (parseInt(failEl.value, 10) || 0) + 2);
      showStatus("Natural 1! 2 Death Save Failures!");
    } else if (chosen >= 10) {
      if (succEl) succEl.value = Math.min(3, (parseInt(succEl.value, 10) || 0) + 1);
    } else {
      if (failEl) failEl.value = Math.min(3, (parseInt(failEl.value, 10) || 0) + 1);
    }
    recalculateAll();
    saveSheet(true);
    return;
  }

  // Standard Dice Rack Buttons
  const diceBtn = e.target.closest(".dice-btn");
  if (diceBtn) {
    const sides = parseInt(diceBtn.dataset.sides, 10);
    conditionImposedDiceMode = null;
    currentDiceMode = manualDiceMode;
    updateDiceModeUI();
    if (sides === 20) {
      performD20Roll(0, "1d20");
    } else {
      const roll = Math.floor(Math.random() * sides) + 1;
      playDiceSound("roll");
      updateDiceBadgeDisplay(roll, `1d${sides}`);
      addDiceHistory(`1d${sides}`, roll, { formula: `1d${sides}`, label: `1d${sides}` });
    }
    return;
  }

  // Skill, Save, and Ability Check Roll Buttons
  const rollTrigger = e.target.closest(".roll-btn");
  if (rollTrigger) {
    let bonus = 0;
    let label = "Check";
    const rollType = rollTrigger.dataset.type;

    if (rollType === "save") {
      const attr = rollTrigger.dataset.attr;
      bonus = parseInt(document.getElementById(`save_val_${attr}`)?.textContent, 10) || 0;
      label = `${attr.toUpperCase()} Save`;

      const conditionMode = applyConditionRollMode("save", attr);
      if (conditionMode === "autoFail") {
        updateDiceBadgeDisplay("FAIL", `${attr.toUpperCase()} Save Auto-Fail`);
        addDiceHistory(`${attr.toUpperCase()} Save — AUTO-FAIL (condition)`, "FAIL");
        showStatus(`${attr.toUpperCase()} save automatically fails due to an active condition.`);
        return;
      }
    } else if (rollType === "check") {
      const attr = rollTrigger.dataset.attr;
      bonus = parseInt(document.getElementById(`mod_${attr}`)?.textContent, 10) || 0;
      label = `${attr.toUpperCase()} Check`;
      applyConditionRollMode("check");
    } else if (rollType === "skill") {
      const row = rollTrigger.closest(".skill-row");
      bonus = parseInt(row?.querySelector(".skill-val")?.textContent, 10) || 0;
      label = row?.querySelector(".skill-label")?.textContent.trim() || "Skill";
      applyConditionRollMode("check");
    }

    performD20Roll(bonus, label);
    return;
  }

  // Weapons Add / Delete
  if (e.target.id === "addWeaponBtn" || e.target.closest("#addWeaponBtn") || e.target.closest(".btn-add-weapon")) {
    if (!Array.isArray(myCharacterWeapons)) myCharacterWeapons = [];
    myCharacterWeapons.push({ name: "", ability: "str", prof: true, magic: 0, atk: "", dmg: "", type: "", notes: "", ammoResName: "" });
    saveSheet(false);
    renderWeapons();
    showStatus("Weapon Added!");
    return;
  }

  if (e.target.classList.contains("weapon-delete-btn") && !e.target.classList.contains("inv-item-delete")) {
    const idx = parseInt(e.target.dataset.index, 10);
    const removed = myCharacterWeapons.splice(idx, 1)[0];
    while (myCharacterWeapons.length < 2) {
      myCharacterWeapons.push({ name: "", ability: "str", prof: true, magic: 0, atk: "", dmg: "", type: "", notes: "", ammoResName: "" });
    }
    saveSheet(false);
    renderWeapons();
    if (removed && stripRichHtmlToPlainText(removed.name)) {
      showStatus(`Removed "${stripRichHtmlToPlainText(removed.name)}"`, {
        actionLabel: "Undo",
        duration: 5000,
        onAction: () => {
          myCharacterWeapons.splice(Math.min(idx, myCharacterWeapons.length), 0, removed);
          renderWeapons();
          saveSheet(false);
        }
      });
    }
    return;
  }

  if (e.target.classList.contains("trait-card-delete") && !e.target.classList.contains("companion-delete-btn")) {
    const idx = parseInt(e.target.dataset.index, 10);
    const removed = myCharacterTraits.splice(idx, 1)[0];
    saveSheet(false);
    renderMyTraits();
    if (removed) {
      showStatus(`Removed "${stripRichHtmlToPlainText(removed.name) || "Ability"}"`, {
        actionLabel: "Undo",
        duration: 5000,
        onAction: () => {
          myCharacterTraits.splice(Math.min(idx, myCharacterTraits.length), 0, removed);
          renderMyTraits();
          saveSheet(false);
        }
      });
    }
    return;
  }

  if (e.target.classList.contains("trait-expand-btn") || e.target.closest(".trait-expand-btn")) {
    const btn = e.target.closest(".trait-expand-btn");
    const card = btn.closest(".trait-card");
    const idx = parseInt(card.dataset.index, 10);
    card.classList.toggle("expanded");
    const isExp = card.classList.contains("expanded");
    btn.innerHTML = `${isExp ? "Collapse" : "Expand"} <span class="trait-expand-icon">${isExp ? "&blacktriangle;" : "&blacktriangledown;"}</span>`;
    if (myCharacterTraits[idx]) myCharacterTraits[idx].isExpanded = isExp;
    saveSheet(true);
    return;
  }

  if (e.target.classList.contains("spell-expand-btn") || e.target.closest(".spell-expand-btn")) {
    const btn = e.target.closest(".spell-expand-btn");
    const card = btn.closest(".spell-card");
    const idx = parseInt(card.dataset.index, 10);
    card.classList.toggle("expanded");
    const isExp = card.classList.contains("expanded");
    btn.innerHTML = `${isExp ? "Collapse" : "Expand"} <span class="trait-expand-icon">${isExp ? "&blacktriangle;" : "&blacktriangledown;"}</span>`;
    if (myCharacterSpells[idx]) myCharacterSpells[idx].isExpanded = isExp;
    saveSheet(true);
    return;
  }

  if (e.target.id === "toggleAllTraitsBtn") {
    const shouldExpand = e.target.textContent.includes("Expand");
    myCharacterTraits.forEach((t) => { t.isExpanded = shouldExpand; });
    e.target.textContent = shouldExpand ? "Collapse All" : "Expand All";
    saveSheet(true);
    renderMyTraits();
    return;
  }

  if (e.target.id === "toggleAllSpellsBtn") {
    const shouldExpand = e.target.textContent.includes("Expand");
    myCharacterSpells.forEach((s) => { s.isExpanded = shouldExpand; });
    e.target.textContent = shouldExpand ? "Collapse All" : "Expand All";
    saveSheet(true);
    renderMySpells();
    return;
  }

  if (e.target.classList.contains("spell-card-delete")) {
    const idx = parseInt(e.target.dataset.index, 10);
    const removed = myCharacterSpells.splice(idx, 1)[0];
    saveSheet(false);
    renderMySpells();
    if (removed) {
      showStatus(`Removed "${stripRichHtmlToPlainText(removed.name) || "Spell"}"`, {
        actionLabel: "Undo",
        duration: 5000,
        onAction: () => {
          myCharacterSpells.splice(Math.min(idx, myCharacterSpells.length), 0, removed);
          renderMySpells();
          saveSheet(false);
        }
      });
    }
    return;
  }

  if (e.target.classList.contains("char-delete-btn")) {
    const row = e.target.closest(".char-item-row");
    const roster = getRoster();
    const charIdToDelete = row.dataset.id;
    const charName = roster[charIdToDelete]?.name || "character";
    openConfirmModal({
      title: "Delete Character",
      message: `Permanently delete "${charName}"?`,
      confirmLabel: "Delete",
      onConfirm: () => {
        const freshRoster = getRoster();
        delete freshRoster[charIdToDelete];
        saveRoster(freshRoster);
        if (activeCharId === charIdToDelete) {
          const remaining = Object.keys(freshRoster);
          if (remaining.length > 0) {
            activeCharId = remaining[0];
            localStorage.setItem(ACTIVE_CHAR_ID_KEY, activeCharId);
            loadSheet();
          } else {
            resetSheet();
          }
        }
        renderCharList();
      }
    });
    return;
  }

  if (e.target.closest(".char-item-info") || e.target.classList.contains("char-select-btn")) {
    const row = e.target.closest(".char-item-row");
    activeCharId = row.dataset.id;
    localStorage.setItem(ACTIVE_CHAR_ID_KEY, activeCharId);
    applyCharacterData(getRoster()[activeCharId]);
    closeModal("loadModal");
    showStatus("Character Loaded");
    return;
  }

  if (e.target.id === "helpLinkBtn") {
    document.getElementById("helpModal")?.classList.add("open");
    return;
  }
});

/* ==========================================================================
   INPUT, CHANGE & KEYBOARD LISTENERS
   ========================================================================== */

document.getElementById("themeSelect")?.addEventListener("change", (e) => {
  applyTheme(e.target.value);
});

document.getElementById("quickSkillSearch")?.addEventListener("input", () => {
  filterSkillsMatrix();
});

document.getElementById("avatarFileInput")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (evt) => {
    const rawData = evt.target.result;
    const img = new Image();
    img.onload = () => {
      const maxDim = 320;
      let width = img.width;
      let height = img.height;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      myCharacterAvatar = canvas.toDataURL("image/jpeg", 0.82);
      renderAvatar();
      saveSheet(false);
      showStatus("Avatar Updated!");
    };
    img.onerror = () => {
      myCharacterAvatar = rawData;
      renderAvatar();
      saveSheet(false);
      showStatus("Avatar Updated!");
    };
    img.src = rawData;
  };
  reader.readAsDataURL(file);
});

function applyClassDefaultsFromSelection(className) {
  const def = DND_CLASS_DEFAULTS[className];
  if (!def) return;

  const hdSizeEl = document.getElementById("hitDieSize");
  const spellAbilEl = document.getElementById("spellAbility");
  const resNameEl = document.getElementById("classResourceName");
  const currentSaves = ["str", "dex", "con", "int", "wis", "cha"].filter((s) => document.getElementById(`save_${s}`)?.checked);
  const curSpellAbil = getPlainTextFieldValue(spellAbilEl);
  const curResName = getPlainTextFieldValue(resNameEl);
  const curHitDie = hdSizeEl ? hdSizeEl.value : "8";
  const hasExistingCustom = currentSaves.length > 0 || (curHitDie !== "8" && curHitDie !== def.hitDie) || (curSpellAbil && def.spellAbility && curSpellAbil.toUpperCase() !== def.spellAbility);

  const commitDefaults = () => {
    if (hdSizeEl) hdSizeEl.value = def.hitDie;
    ["str", "dex", "con", "int", "wis", "cha"].forEach((s) => {
      const cb = document.getElementById(`save_${s}`);
      if (cb) cb.checked = def.saves.includes(s);
    });
    if (def.spellAbility && spellAbilEl) setFieldInputValue(spellAbilEl, def.spellAbility);
    if (def.resourceName && resNameEl && !curResName) setFieldInputValue(resNameEl, def.resourceName);
    recalculateAll();
    saveSheet(false);
    showStatus(`Applied ${className} defaults (d${def.hitDie}, ${def.saves.map((s) => s.toUpperCase()).join("/")} saves)`);
  };

  if (!hasExistingCustom) {
    commitDefaults();
  } else {
    showStatus(`Selected ${className} — update Hit Die, saves & spell stat?`, {
      actionLabel: "Apply Defaults",
      onAction: commitDefaults
    });
  }
}

function applyRaceDefaultsFromSelection(raceName) {
  const targetSpeed = DND_RACE_SPEEDS[raceName] ?? 30;
  const speedEl = document.getElementById("charSpeed");
  if (!speedEl) return;
  const curSpeed = parseInt(speedEl.value, 10) || 30;
  if (curSpeed === targetSpeed) return;

  const commitSpeed = () => {
    speedEl.value = targetSpeed;
    recalculateAll();
    saveSheet(false);
    showStatus(`Set speed to ${targetSpeed} ft for ${raceName}`);
  };

  if (curSpeed === 30) {
    commitSpeed();
  } else {
    showStatus(`${raceName} base speed is ${targetSpeed} ft`, {
      actionLabel: `Set ${targetSpeed} ft`,
      onAction: commitSpeed
    });
  }
}

function checkConditionAutoBreakConcentration(condKey) {
  if (!INCAPACITATING_CONDITIONS.has(condKey)) return;
  const concSpell = getPlainTextFieldValue(document.getElementById("spellConcentration"));
  if (concSpell) {
    const label = CONDITION_EFFECTS[condKey]?.label || condKey;
    dropConcentration(`Concentration on ${concSpell} broken (${label})!`);
  }
}

function initDropdownKeyboardNavigation(inputId, dropdownId) {
  const input = document.getElementById(inputId);
  const dropdown = document.getElementById(dropdownId);
  if (!input || !dropdown) return;

  input.addEventListener("keydown", (e) => {
    const items = Array.from(dropdown.querySelectorAll(".dropdown-item[data-name]"));
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!dropdown.classList.contains("open")) {
        if (inputId === "charClass") renderClassDropdown(getPlainTextFieldValue(input));
        else renderRaceDropdown(getPlainTextFieldValue(input));
        dropdown.classList.add("open");
        input.setAttribute("aria-expanded", "true");
      }
      const freshItems = Array.from(dropdown.querySelectorAll(".dropdown-item[data-name]"));
      if (!freshItems.length) return;
      const curIdx = freshItems.findIndex((it) => it.classList.contains("kb-active"));
      freshItems.forEach((it) => it.classList.remove("kb-active"));
      const nextIdx = e.key === "ArrowDown"
        ? (curIdx + 1) % freshItems.length
        : (curIdx - 1 + freshItems.length) % freshItems.length;
      freshItems[nextIdx].classList.add("kb-active");
      freshItems[nextIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && dropdown.classList.contains("open")) {
      const active = items.find((it) => it.classList.contains("kb-active")) || items[0];
      if (active) {
        e.preventDefault();
        active.click();
      }
    } else if (e.key === "Escape" && dropdown.classList.contains("open")) {
      e.preventDefault();
      dropdown.classList.remove("open");
      input.setAttribute("aria-expanded", "false");
    }
  });
}

document.getElementById("charClass")?.addEventListener("focus", (e) => {
  renderClassDropdown(getPlainTextFieldValue(e.target));
  document.getElementById("classDropdown")?.classList.add("open");
  e.target.setAttribute("aria-expanded", "true");
});

document.getElementById("charClass")?.addEventListener("input", (e) => {
  renderClassDropdown(getPlainTextFieldValue(e.target));
  document.getElementById("classDropdown")?.classList.add("open");
  e.target.setAttribute("aria-expanded", "true");
});

document.getElementById("charSubclass")?.addEventListener("focus", (e) => {
  renderSubclassDropdown(getPlainTextFieldValue(e.target));
  document.getElementById("subclassDropdown")?.classList.add("open");
  e.target.setAttribute("aria-expanded", "true");
});

document.getElementById("charSubclass")?.addEventListener("input", (e) => {
  renderSubclassDropdown(getPlainTextFieldValue(e.target));
  document.getElementById("subclassDropdown")?.classList.add("open");
  e.target.setAttribute("aria-expanded", "true");
});

document.getElementById("charRace")?.addEventListener("focus", (e) => {
  renderRaceDropdown(getPlainTextFieldValue(e.target));
  document.getElementById("raceDropdown")?.classList.add("open");
  e.target.setAttribute("aria-expanded", "true");
});

document.getElementById("charRace")?.addEventListener("input", (e) => {
  renderRaceDropdown(getPlainTextFieldValue(e.target));
  document.getElementById("raceDropdown")?.classList.add("open");
  e.target.setAttribute("aria-expanded", "true");
});

initDropdownKeyboardNavigation("charClass", "classDropdown");
initDropdownKeyboardNavigation("charSubclass", "subclassDropdown");
initDropdownKeyboardNavigation("charRace", "raceDropdown");

document.getElementById("themeDropdownWrapper")?.addEventListener("keydown", (e) => {
  const menu = document.getElementById("themeDropdownMenu");
  const trigger = document.getElementById("themeDropdownBtn");
  if (!menu || !trigger) return;
  const items = Array.from(menu.querySelectorAll(".theme-menu-item[data-theme]"));
  if (e.target === trigger && (e.key === "Enter" || e.key === " " || e.key === "ArrowDown")) {
    e.preventDefault();
    menu.classList.add("open");
    trigger.setAttribute("aria-expanded", "true");
    (menu.querySelector(".theme-menu-item.active") || items[0])?.focus();
    return;
  }
  if (!menu.classList.contains("open") || !items.length) return;
  const idx = items.indexOf(document.activeElement);
  if (e.key === "ArrowDown") {
    e.preventDefault();
    items[(idx + 1) % items.length]?.focus();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    items[(idx - 1 + items.length) % items.length]?.focus();
  } else if (e.key === "Enter" || e.key === " ") {
    if (idx !== -1) {
      e.preventDefault();
      items[idx].click();
      trigger.focus();
    }
  } else if (e.key === "Escape") {
    e.preventDefault();
    menu.classList.remove("open");
    trigger.setAttribute("aria-expanded", "false");
    trigger.focus();
  }
});

document.getElementById("spellSearchInput")?.addEventListener("input", (e) => {
  filterAndRenderSpells(e.target.value);
});

document.getElementById("traitSearchInput")?.addEventListener("input", (e) => {
  filterAndRenderTraits(e.target.value);
});

document.getElementById("commandPaletteInput")?.addEventListener("input", (e) => {
  renderCommandPaletteResults(e.target.value);
});

document.getElementById("commandPaletteInput")?.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (currentQuickSearchResults.length > 0) {
      quickSearchSelectedIndex = (quickSearchSelectedIndex + 1) % currentQuickSearchResults.length;
      updateQuickSearchSelectionHighlight();
    }
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (currentQuickSearchResults.length > 0) {
      quickSearchSelectedIndex = (quickSearchSelectedIndex - 1 + currentQuickSearchResults.length) % currentQuickSearchResults.length;
      updateQuickSearchSelectionHighlight();
    }
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (currentQuickSearchResults.length > 0 && currentQuickSearchResults[quickSearchSelectedIndex]) {
      navigateToSearchedThing(currentQuickSearchResults[quickSearchSelectedIndex]);
    }
  }
});

document.getElementById("filterSpellbookInput")?.addEventListener("input", () => {
  renderMySpells();
});

document.getElementById("filterTraitsInput")?.addEventListener("input", () => {
  renderMyTraits();
});

document.getElementById("filterInventoryInput")?.addEventListener("input", () => {
  renderStructuredInventory();
});

document.getElementById("customDiceFormulaInput")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    rollCustomFormula(e.target.value.trim());
  }
});

document.getElementById("campaignRoomInput")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    document.getElementById("joinCampaignBtn")?.click();
  }
});

document.getElementById("dmRoomCodeInput")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    document.getElementById("createCampaignBtn")?.click();
  }
});

document.getElementById("hpModalAmount")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    applyHpAdjustment("damage");
  }
});

document.addEventListener("change", (e) => {
  if (e.target.type === "checkbox" && e.target.classList.contains("save-field")) {
    recalculateAll();
    saveSheet(false);
  }
  if (e.target.id === "hitDieSize" || e.target.id === "classPtsRestType" || e.target.id === "pactSlotLevel") {
    saveSheet(true);
  }
  if (e.target.id === "autoShareRollsCb") {
    localStorage.setItem(AUTO_SHARE_ROLLS_KEY, e.target.checked ? "true" : "false");
    showStatus(e.target.checked ? "Auto-sharing rolls to Party Chat" : "Auto-share disabled");
  }
  if (e.target.classList.contains("spell-prep-cb")) {
    const idx = parseInt(e.target.dataset.index, 10);
    if (myCharacterSpells[idx]) {
      myCharacterSpells[idx].prepared = e.target.checked;
      syncPreparedSpellsCount();
      renderMySpells();
      saveSheet(true);
    }
  }
  if (e.target.classList.contains("wpn-smart-select") || e.target.classList.contains("wpn-smart-cb")) {
    const entry = e.target.closest(".attack-entry");
    const idx = entry ? parseInt(entry.dataset.index, 10) : -1;
    const prop = e.target.dataset.prop;
    if (myCharacterWeapons[idx] && prop) {
      myCharacterWeapons[idx][prop] = e.target.type === "checkbox"
        ? e.target.checked
        : (prop === "magic" ? (parseInt(e.target.value, 10) || 0) : e.target.value);
      recalculateAll();
      saveSheet(true);
    }
  }
  if (e.target.classList.contains("trait-rest-select")) {
    const idx = parseInt(e.target.dataset.index, 10);
    if (myCharacterTraits[idx]) {
      myCharacterTraits[idx].restType = e.target.value;
      saveSheet(true);
    }
  }
  if (e.target.classList.contains("custom-res-field") && e.target.dataset.prop === "restType") {
    const card = e.target.closest(".custom-res-card");
    const idx = card ? parseInt(card.dataset.index, 10) : -1;
    if (myCustomResources[idx]) {
      myCustomResources[idx].restType = e.target.value;
      saveSheet(true);
    }
  }
  if (e.target.id === "shortRestArcaneCb" || e.target.id === "longRestExhaustionCb") {
    renderRestModalContent();
  }
  if (e.target.classList.contains("inv-item-field") && e.target.type === "checkbox") {
    const row = e.target.closest(".inv-item-row");
    if (row) {
      const idx = parseInt(row.dataset.index, 10);
      if (myStructuredInventory[idx]) {
        myStructuredInventory[idx].equipped = e.target.checked;
        saveSheet(true);
      }
    }
  }
});

document.addEventListener("input", (e) => {
  if (e.target.classList.contains("save-field") && e.target.type !== "checkbox") {
    recalculateAll();
    saveSheet(true);

    if (e.target.id && e.target.id.startsWith("slot")) {
      const lvl = e.target.id.replace(/\D/g, "");
      if (lvl) updateSlotPips(lvl);
    }
    if (e.target.id === "pactSlotsCur" || e.target.id === "pactSlotsMax") {
      updatePactSlotPips();
    }
  }

  if (e.target.classList.contains("trait-uses-cur") || e.target.classList.contains("trait-uses-max")) {
    const idx = parseInt(e.target.dataset.index, 10);
    const t = myCharacterTraits[idx];
    if (t) {
      if (e.target.classList.contains("trait-uses-max")) {
        t.maxUses = Math.max(0, parseInt(e.target.value, 10) || 0);
        t.curUses = Math.min(t.maxUses, parseInt(t.curUses ?? t.maxUses, 10) || 0);
        if (t.maxUses === 0) renderMyTraits();
      } else {
        t.curUses = Math.min(t.maxUses || 999, Math.max(0, parseInt(e.target.value, 10) || 0));
      }
      saveSheet(true);
    }
  }

  if (e.target.classList.contains("custom-spell-field")) {
    const card = e.target.closest(".spell-card");
    if (card) {
      const idx = parseInt(card.dataset.index, 10);
      if (myCharacterSpells[idx]) {
        const val = getFieldInputValue(e.target);
        myCharacterSpells[idx][e.target.dataset.prop] = val;
        if (e.target.dataset.prop === "name") {
          const concBtn = card.querySelector(".spell-conc-btn");
          if (concBtn) concBtn.dataset.spellName = stripRichHtmlToPlainText(val);
        }
        saveSheet(true);
      }
    }
  }

  if (e.target.classList.contains("custom-trait-field")) {
    const card = e.target.closest(".trait-card");
    if (card) {
      const idx = parseInt(card.dataset.index, 10);
      if (myCharacterTraits[idx]) {
        myCharacterTraits[idx][e.target.dataset.prop] = getFieldInputValue(e.target);
        saveSheet(true);
      }
    }
  }

  if (e.target.classList.contains("wpn-field")) {
    const entry = e.target.closest(".attack-entry");
    if (entry) {
      const idx = parseInt(entry.dataset.index, 10);
      if (myCharacterWeapons[idx]) {
        myCharacterWeapons[idx][e.target.dataset.prop] = getFieldInputValue(e.target);
        if (e.target.dataset.prop === "atk") {
          myCharacterWeapons[idx].ability = "manual";
          const sel = entry.querySelector('.wpn-smart-select[data-prop="ability"]');
          if (sel) sel.value = "manual";
        }
        saveSheet(true);
      }
    }
  }

  if (e.target.classList.contains("custom-res-field")) {
    const card = e.target.closest(".custom-res-card");
    if (card) {
      const idx = parseInt(card.dataset.index, 10);
      if (myCustomResources[idx]) {
        const prop = e.target.dataset.prop;
        if (prop === "name") myCustomResources[idx][prop] = getFieldInputValue(e.target);
        else if (prop === "restType") myCustomResources[idx][prop] = e.target.value;
        else myCustomResources[idx][prop] = parseInt(e.target.value, 10) || 0;
        saveSheet(true);
      }
    }
  }
  if (e.target.id === "lvlUpHpGainInput" && levelUpDraft) {
    levelUpDraft.hpGain = Math.max(1, parseInt(e.target.value, 10) || 1);
    const oldMaxHp = parseInt(document.getElementById("maxHp")?.value, 10) || 10;
    const prevEl = document.getElementById("lvlUpHpPreview");
    if (prevEl) prevEl.textContent = `Max HP: ${oldMaxHp} → ${oldMaxHp + levelUpDraft.hpGain}`;
  }
  if (e.target.classList.contains("lvlup-subclass-input") && levelUpDraft) {
    const idx = parseInt(e.target.dataset.trackIdx, 10);
    if (levelUpDraft.tracks[idx]) levelUpDraft.tracks[idx].subclass = e.target.value;
    renderUnlockedFeaturesList();
  }

  if (e.target.classList.contains("inv-item-field") && e.target.type !== "checkbox") {
    const row = e.target.closest(".inv-item-row");
    if (row) {
      const idx = parseInt(row.dataset.index, 10);
      if (myStructuredInventory[idx]) {
        const prop = e.target.dataset.prop;
        myStructuredInventory[idx][prop] = prop === "name" ? getFieldInputValue(e.target) : (parseFloat(e.target.value) || 0);
        updateWealthAndEncumbrance();
        saveSheet(true);
      }
    }
  }

  if (e.target.classList.contains("companion-field")) {
    const card = e.target.closest(".companion-card");
    if (card) {
      const idx = parseInt(card.dataset.index, 10);
      if (myCompanions[idx]) {
        myCompanions[idx][e.target.dataset.prop] = getFieldInputValue(e.target);
        saveSheet(true);
      }
    }
  }

  if (e.target.id && e.target.id.startsWith("handoutCoin")) {
    updateHandoutCoinSplit();
  }
  if (e.target.id === "handoutSearchInput") {
    renderHandoutsGrid();
  }
  if (e.target.id === "quickWeaponFilterInput") {
    renderHandoutPresets(e.target.value);
  }
});

document.addEventListener("focusout", (e) => {
  if (
    e.target.classList.contains("save-field") ||
    e.target.classList.contains("custom-spell-field") ||
    e.target.classList.contains("custom-trait-field") ||
    e.target.classList.contains("wpn-field") ||
    e.target.classList.contains("custom-res-field") ||
    e.target.classList.contains("inv-item-field") ||
    e.target.classList.contains("companion-field")
  ) {
    if (e.target.type !== "checkbox") saveSheet(true);
  }
});

document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target instanceof HTMLElement) {
    const roleBtn = e.target.closest('[role="button"][tabindex="0"]');
    if (
      roleBtn &&
      !["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(e.target.tagName) &&
      !e.target.isContentEditable &&
      (e.target === roleBtn || !e.target.closest("input, textarea, select, button, [contenteditable='true']"))
    ) {
      e.preventDefault();
      roleBtn.click();
      return;
    }
  }
  if (e.key === "Tab") {
    const openModals = Array.from(document.querySelectorAll(".modal-backdrop.open"));
    const topModal = openModals[openModals.length - 1];
    if (topModal) {
      const focusable = Array.from(
        topModal.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [contenteditable="true"], [tabindex]:not([tabindex="-1"])')
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length > 0) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && (document.activeElement === first || !topModal.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !topModal.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  }
  if (e.key === "Escape") {
    closeAllModals();
    closeCastSpellPopover();
    currentInspectedMemberId = null;
    if (isDiceRollerOpen) toggleDiceRoller(false);
    document.getElementById("themeDropdownMenu")?.classList.remove("open");
    document.getElementById("themeDropdownBtn")?.setAttribute("aria-expanded", "false");
    document.getElementById("exportDropdownMenu")?.classList.remove("open");
    document.getElementById("exportBtn")?.setAttribute("aria-expanded", "false");
    document.getElementById("commandSecondaryTools")?.classList.remove("open");
    document.getElementById("mobileToolsMenuBtn")?.setAttribute("aria-expanded", "false");
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    openCommandPalette();
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    e.preventDefault();
    saveSheet(false);
  }

  // Sheet-wide Single-Key Shortcuts (1-7 switch tabs, R toggles Dice Roller)
  if (!e.ctrlKey && !e.metaKey && !e.altKey) {
    const tag = e.target?.tagName;
    const isEditing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable;
    const modalOpen = Boolean(document.querySelector(".modal-backdrop.open"));
    if (!isEditing && !modalOpen) {
      const tabKeys = {
        "1": "tab-stats",
        "2": "tab-traits",
        "3": "tab-spells",
        "4": "tab-inventory",
        "5": "tab-companions",
        "6": "tab-journal",
        "7": "tab-owlbear"
      };
      if (tabKeys[e.key]) {
        e.preventDefault();
        switchMainTab(tabKeys[e.key]);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        toggleDiceRoller();
      }
    }
  }
});

/* ==========================================================================
   FILE RESTORE & IMPORTER LISTENERS
   ========================================================================== */

document.getElementById("restoreFile")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const parsed = JSON.parse(evt.target.result);
      const roster = getRoster();
      if (parsed.allRoster) {
        Object.assign(roster, parsed.allRoster);
        const keys = Object.keys(parsed.allRoster);
        if (keys.length > 0) {
          activeCharId = keys[0];
          localStorage.setItem(ACTIVE_CHAR_ID_KEY, activeCharId);
        }
      } else if (parsed.character) {
        const charId = parsed.character.id || "char_" + Date.now();
        roster[charId] = parsed.character;
        activeCharId = charId;
        localStorage.setItem(ACTIVE_CHAR_ID_KEY, activeCharId);
      }
      saveRoster(roster);
      loadSheet();
      showStatus("Sheet Restored!");
    } catch (err) {
      showStatus("Invalid backup file.", 3800);
    }
  };
  reader.readAsText(file);
});

document.getElementById("parchmentFileInput")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const parsed = JSON.parse(evt.target.result);
      importFromPconParchment(parsed);
      closeModal("importHubModal");
    } catch (err) {
      showStatus("Invalid PC on Parchment JSON file.", 3800);
    }
  };
  reader.readAsText(file);
});

document.getElementById("dndbeyondFileInput")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const parsed = JSON.parse(evt.target.result);
      importFromDnDBeyond(parsed);
      closeModal("importHubModal");
    } catch (err) {
      showStatus("Invalid D&D Beyond JSON file.", 3800);
    }
  };
  reader.readAsText(file);
});

/* ==========================================================================
   5E CONDITIONS EXPLAINER (RULES & MECHANICS ON CLICK)
   ========================================================================== */

const CONDITIONS_DATA = {
  blinded: {
    name: "Blinded",
    summary: "A blinded creature can't see and automatically fails any ability check that requires sight.",
    rules: [
      "Attack rolls against the creature have Advantage.",
      "The creature's attack rolls have Disadvantage.",
      "Automatically fails any ability check requiring vision or sight."
    ]
  },
  charmed: {
    name: "Charmed",
    summary: "A charmed creature cannot attack the charmer or target them with harmful abilities or magical effects.",
    rules: [
      "Cannot attack the charmer or target the charmer with harmful abilities or magical effects.",
      "The charmer has Advantage on any ability check to interact socially with the creature."
    ]
  },
  deafened: {
    name: "Deafened",
    summary: "A deafened creature can't hear and automatically fails any ability check that requires hearing.",
    rules: [
      "Automatically fails any ability check that requires hearing.",
      "Unaffected by auditory or verbal spell effects that rely strictly on sound."
    ]
  },
  frightened: {
    name: "Frightened",
    summary: "A frightened creature is overwhelmed by terror from the source of its fear.",
    rules: [
      "Disadvantage on ability checks and attack rolls while the source of fear is within line of sight.",
      "Cannot willingly move closer to the source of its fear."
    ]
  },
  grappled: {
    name: "Grappled",
    summary: "A grappled creature is held fast. Its speed becomes 0, and it cannot benefit from any speed bonuses.",
    rules: [
      "Speed becomes 0 and cannot benefit from any bonus to its speed.",
      "Condition ends if the grappler is incapacitated or an effect moves the creature out of reach (e.g. Thunderwave)."
    ]
  },
  incapacitated: {
    name: "Incapacitated",
    summary: "An incapacitated creature is unable to act or react in any capacity.",
    rules: [
      "Cannot take any actions or reactions.",
      "Concentration on spells is immediately broken."
    ]
  },
  invisible: {
    name: "Invisible",
    summary: "An invisible creature is impossible to see without the aid of magic or a special sense.",
    rules: [
      "Heavily obscured for the purpose of hiding; location can still be detected by noises or tracks.",
      "Attack rolls against the creature have Disadvantage.",
      "The creature's attack rolls have Advantage."
    ]
  },
  paralyzed: {
    name: "Paralyzed",
    summary: "A paralyzed creature is incapacitated and entirely unable to move or speak.",
    rules: [
      "Incapacitated: cannot take actions or reactions.",
      "Speed is 0 and cannot move or speak.",
      "Automatically fails Strength and Dexterity saving throws.",
      "Attack rolls against the creature have Advantage.",
      "Any attack that hits the creature within 5 feet is an automatic Critical Hit!"
    ]
  },
  petrified: {
    name: "Petrified",
    summary: "Transformed, along with nonmagical objects worn or carried, into an inanimate stone substance.",
    rules: [
      "Incapacitated, unaware of surroundings, ceases aging, and weight multiplies tenfold.",
      "Automatically fails Strength and Dexterity saving throws.",
      "Attack rolls against the creature have Advantage.",
      "Resistance to all damage types; immune to poison and disease."
    ]
  },
  poisoned: {
    name: "Poisoned",
    summary: "A poisoned creature is afflicted by bodily toxins or venom.",
    rules: [
      "Disadvantage on all attack rolls and ability checks."
    ]
  },
  prone: {
    name: "Prone",
    summary: "The creature is lying flat on the ground.",
    rules: [
      "Only movement option is crawling (costs 1 extra foot per foot moved).",
      "Standing up costs half of total movement speed.",
      "The creature's attack rolls have Disadvantage.",
      "Melee attacks against the creature within 5 feet have Advantage.",
      "Ranged attack rolls against the creature beyond 5 feet have Disadvantage."
    ]
  },
  restrained: {
    name: "Restrained",
    summary: "A restrained creature's limbs or body are pinned, bound, or entangled.",
    rules: [
      "Speed becomes 0 and cannot benefit from any bonus to speed.",
      "Attack rolls against the creature have Advantage.",
      "The creature's attack rolls have Disadvantage.",
      "Disadvantage on Dexterity saving throws."
    ]
  },
  stunned: {
    name: "Stunned",
    summary: "A stunned creature is dazed, incapacitated, and unable to react effectively.",
    rules: [
      "Incapacitated: cannot take actions or reactions.",
      "Speed is 0 and can speak only falteringly.",
      "Automatically fails Strength and Dexterity saving throws.",
      "Attack rolls against the creature have Advantage."
    ]
  },
  unconscious: {
    name: "Unconscious",
    summary: "An unconscious creature is incapacitated, completely unaware, and in a state of total helplessness.",
    rules: [
      "Incapacitated: cannot take actions or reactions.",
      "Drops whatever it is holding and falls Prone.",
      "Automatically fails Strength and Dexterity saving throws.",
      "Attack rolls against the creature have Advantage.",
      "Any attack that hits the creature within 5 feet is an automatic Critical Hit!"
    ]
  },
  exhaustion: {
    name: "Exhaustion",
    summary: "Exhaustion is measured in six cumulative levels. A Long Rest reduces exhaustion by 1 level if food and water were consumed.",
    rules: [
      "Level 1: Disadvantage on ability checks",
      "Level 2: Speed halved",
      "Level 3: Disadvantage on attack rolls and saving throws",
      "Level 4: Hit point maximum halved",
      "Level 5: Speed reduced to 0",
      "Level 6: Immediate Death"
    ]
  }
};

const CONDITION_EXPLAINER_TONE_RANK = { neutral: 0, positive: 1, warning: 2, critical: 3 };

function getConditionExplainerModel(condKey) {
  const items = [];
  let severity = "neutral";
  const addTag = (text, tone) => {
    items.push({ text, tone });
    if (CONDITION_EXPLAINER_TONE_RANK[tone] > CONDITION_EXPLAINER_TONE_RANK[severity]) {
      severity = tone;
    }
  };

  if (condKey === "exhaustion") {
    const level = getExhaustionLevel();
    if (level >= 1) addTag("Ability Checks: DIS", "warning");
    if (level >= 3) addTag("Attack Rolls: DIS", "warning");
    if (level >= 3) addTag("Saving Throws: DIS", "warning");
    if (level >= 5) addTag("Speed: 0 ft", "warning");
    else if (level >= 2) addTag("Speed: Halved", "warning");
    if (level >= 4) addTag("Max HP: Halved", "warning");
    if (level >= 6) addTag("Death", "critical");

    return {
      items,
      severity,
      active: level > 0,
      label: level > 0 ? `Current Exhaustion ${level}` : "No Levels Active",
      hint: level > 0 ? "Applied to sheet" : "Preview"
    };
  }

  const effect = CONDITION_EFFECTS[condKey];
  if (!effect) {
    return { items, severity, active: false, label: "Sheet Impact", hint: "Preview" };
  }

  if (effect.abilityChecks === "dis") addTag("Ability Checks: DIS", "warning");
  else if (effect.abilityChecks === "adv") addTag("Ability Checks: ADV", "positive");
  if (effect.attackRolls === "dis") addTag("Attack Rolls: DIS", "warning");
  else if (effect.attackRolls === "adv") addTag("Attack Rolls: ADV", "positive");
  if (effect.savingThrows === "dis") addTag("Saving Throws: DIS", "warning");
  else if (effect.savingThrows === "adv") addTag("Saving Throws: ADV", "positive");
  if (effect.saveDis?.length) {
    addTag(`${effect.saveDis.map((s) => s.toUpperCase()).join(" & ")} Saves: DIS`, "warning");
  }
  if (effect.autoFailSaves?.length) {
    addTag(`${effect.autoFailSaves.map((s) => s.toUpperCase()).join(" & ")} Saves: AUTO-FAIL`, "critical");
  }
  if (effect.speed === "zero") addTag("Speed: 0 ft", "warning");
  else if (effect.speed === "half") addTag("Speed: Halved", "warning");
  if (effect.maxHp === "half") addTag("Max HP: Halved", "warning");
  if (effect.death) addTag("Death", "critical");

  const active = myActiveConditions.includes(condKey);
  return {
    items,
    severity,
    active,
    label: active ? "Applied to Sheet" : "If Applied",
    hint: active ? "Live" : "Preview"
  };
}

function openConditionExplainer(condKey) {
  const card = document.getElementById("conditionExplainerCard");
  const data = CONDITIONS_DATA[condKey];
  if (!card || !data) return;

  currentExplainingCondition = condKey;
  const model = getConditionExplainerModel(condKey);
  const isActive = model.active;

  const nameEl = document.getElementById("condExplainerName");
  if (nameEl) nameEl.textContent = data.name;

  const badge = document.getElementById("condExplainerBadge");
  if (badge) {
    badge.textContent = isActive ? "Active" : "Inactive";
    badge.className = `condition-explainer-badge ${isActive ? "active" : "inactive"}`;
  }

  card.classList.remove("tone-neutral", "tone-positive", "tone-warning", "tone-critical");
  card.classList.add(`tone-${model.severity}`);

  const effectsWrap = document.getElementById("condExplainerEffectsWrap");
  const effectsLabel = document.getElementById("condExplainerEffectsLabel");
  const effectsHint = document.getElementById("condExplainerEffectsHint");
  const effectTags = document.getElementById("condExplainerEffectTags");
  if (effectsWrap) effectsWrap.hidden = model.items.length === 0;
  if (effectsLabel) effectsLabel.textContent = model.label;
  if (effectsHint) effectsHint.textContent = model.hint;
  if (effectTags) {
    effectTags.innerHTML = model.items.map((item) => (
      `<span class="cond-effect-tag ${item.tone}">${escapeHtml(item.text)}</span>`
    )).join("");
  }

  const toggleBtn = document.getElementById("condExplainerToggleBtn");
  if (toggleBtn) {
    if (condKey === "exhaustion") {
      toggleBtn.textContent = isActive ? "Clear Exhaustion" : "Add 1 Level";
    } else {
      toggleBtn.textContent = isActive ? "Remove Condition" : "Apply Condition";
    }
    toggleBtn.classList.toggle("is-active", isActive);
    toggleBtn.setAttribute("aria-pressed", isActive ? "true" : "false");
  }

  const summaryEl = document.getElementById("condExplainerSummary");
  if (summaryEl) summaryEl.textContent = data.summary;

  const listEl = document.getElementById("condExplainerRulesList");
  if (listEl) {
    listEl.innerHTML = data.rules.map((r) => `<li>${escapeHtml(r)}</li>`).join("");
  }

  card.style.display = "block";
}

function closeConditionExplainer() {
  const card = document.getElementById("conditionExplainerCard");
  if (card) card.style.display = "none";
  currentExplainingCondition = null;
}

function toggleConditionFromExplainer() {
  if (!currentExplainingCondition) return;
  if (currentExplainingCondition === "exhaustion") {
    const el = document.getElementById("exhaustionLevel");
    if (el) {
      const cur = parseInt(el.value, 10) || 0;
      el.value = cur > 0 ? 0 : 1;
      refreshConditionEffects();
      saveSheet(false);
      if (cur > 0) {
        closeConditionExplainer();
      } else {
        openConditionExplainer("exhaustion");
      }
    }
    return;
  }

  const wasActive = myActiveConditions.includes(currentExplainingCondition);
  if (wasActive) {
    myActiveConditions = myActiveConditions.filter((c) => c !== currentExplainingCondition);
  } else {
    myActiveConditions.push(currentExplainingCondition);
  }
  renderConditionChips();
  refreshConditionEffects();
  if (!wasActive) {
    checkConditionAutoBreakConcentration(currentExplainingCondition);
  }
  if (wasActive) {
    closeConditionExplainer();
  } else {
    openConditionExplainer(currentExplainingCondition);
  }
  saveSheet(true);
}

/* ==========================================================================
   DISCORD STATBLOCK & AVRAE MACRO EXPORTER
   ========================================================================== */

function openDiscordExportModal(format = "markdown") {
  const modal = document.getElementById("discordModal");
  if (!modal) return;
  activeDiscordFormat = format || "markdown";
  document.querySelectorAll(".discord-format-tabs .sub-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.format === activeDiscordFormat);
  });
  renderDiscordExport();
  modal.classList.add("open");
}

function renderDiscordExport() {
  const textEl = document.getElementById("discordStatblockText");
  if (!textEl) return;
  const data = getCurrentSheetData();
  const full = extractFullCharacterPayload({ fields: data, spells: myCharacterSpells, traits: myCharacterTraits, weapons: myCharacterWeapons });

  if (activeDiscordFormat === "markdown") {
    textEl.value = generateDiscordMarkdown(full);
  } else if (activeDiscordFormat === "avrae") {
    textEl.value = generateAvraeMacros(full);
  } else {
    textEl.value = generateCompactDiscordCard(full);
  }
}

function generateDiscordMarkdown(c) {
  const name = stripRichHtmlToPlainText(c.name) || "Adventurer";
  const charClass = stripRichHtmlToPlainText(c.charClass || c.class) || "Hero";
  const race = stripRichHtmlToPlainText(c.charRace || c.race) || "";
  const lvl = c.level || 1;
  const hp = c.hp || { cur: 10, max: 10, temp: 0 };
  const pb = c.proficiency ?? getProfBonus(lvl);
  const initVal = Number.isFinite(Number(c.initiative)) ? Number(c.initiative) : 0;
  const attrs = c.attributes || {};

  const statStr = ["str", "dex", "con", "int", "wis", "cha"].map((s) => {
    const att = attrs[s] || { score: 10, mod: 0 };
    const sign = att.mod >= 0 ? `+${att.mod}` : `${att.mod}`;
    return `\`${s.toUpperCase()}\` ${att.score} (${sign})`;
  }).join(" • ");

  const weaponsList = (c.weapons || []).map((w) => {
    const wName = stripRichHtmlToPlainText(w?.name);
    if (!wName) return null;
    const rawAtk = String(w?.atk || "").trim();
    const atkDisp = rawAtk ? (/^[+-]/.test(rawAtk) ? rawAtk : `+${rawAtk}`) : "+0";
    const wDmg = stripRichHtmlToPlainText(w?.dmg) || "1d6";
    const wNotes = stripRichHtmlToPlainText(w?.notes);
    return `• **${wName}**: ${atkDisp} to hit | ${wDmg} dmg ${wNotes ? `(${wNotes})` : ""}`;
  }).filter(Boolean).join("\n") || "• None equipped";

  const spellsList = (c.spells || []).slice(0, 8).map(s => stripRichHtmlToPlainText(s.name)).filter(Boolean).join(", ") || "None prepared";
  const traitsList = (c.traits || []).slice(0, 5).map(t => stripRichHtmlToPlainText(t.name)).filter(Boolean).join(" • ") || "None";

  return `>>> **${name}** — Level ${lvl} ${race ? `${race} ` : ""}${charClass}
**HP:** ${hp.cur}/${hp.max}${hp.temp > 0 ? ` (+${hp.temp} temp)` : ""} | **AC:** ${c.ac || 10} | **Speed:** ${c.speed || 30}ft | **Proficiency:** +${pb} | **Init:** ${initVal >= 0 ? `+${initVal}` : initVal}

**ABILITY SCORES**
${statStr}

**WEAPONS ARSENAL**
${weaponsList}

**PREPARED SPELLS**
${spellsList}

**KEY TRAITS & FEATS**
${traitsList}`;
}

function generateAvraeMacros(c) {
  const name = stripRichHtmlToPlainText(c.name) || "Adventurer";
  const weapons = (c.weapons || []).filter(w => w && stripRichHtmlToPlainText(w.name));
  const spells = (c.spells || []).filter(s => s && stripRichHtmlToPlainText(s.name));

  let out = `# Avrae Discord Bot Commands for ${name}\n\n`;
  out += `# Core Checks & Saves\n`;
  out += `!check init\n`;
  out += `!check perception\n`;
  out += `!check stealth\n`;
  out += `!save con\n`;
  out += `!save dex\n`;
  out += `!save wis\n\n`;

  if (weapons.length > 0) {
    out += `# Weapon Attacks\n`;
    weapons.forEach((w) => {
      out += `!a "${stripRichHtmlToPlainText(w.name)}"\n`;
    });
    out += `\n`;
  }

  if (spells.length > 0) {
    out += `# Spells\n`;
    spells.slice(0, 10).forEach((s) => {
      out += `!cast "${stripRichHtmlToPlainText(s.name)}"\n`;
    });
  }

  return out;
}

function generateCompactDiscordCard(c) {
  const hp = c.hp || { cur: 10, max: 10, temp: 0 };
  const conds = (myActiveConditions || []).join(", ") || "None";
  const conc = getPlainTextFieldValue(document.getElementById("spellConcentration")) || getPlainTextFieldValue(document.getElementById("concentrationSpellInput")) || "None";
  const name = stripRichHtmlToPlainText(c.name) || "Adventurer";
  const charClass = stripRichHtmlToPlainText(c.charClass || c.class) || "Hero";
  return `> **${name}** (Lvl ${c.level || 1} ${charClass}) — HP: **${hp.cur}/${hp.max}**${hp.temp > 0 ? ` (+${hp.temp})` : ""} | AC: **${c.ac || 10}** | Conc: *${conc}* | Status: [${conds}]`;
}

/* ==========================================================================
   PARTY CHAT ENGINE (FIREBASE FIRESTORE REAL-TIME CHAT)
   ========================================================================== */

function playChatNotificationSound() {
  if (isAudioMuted()) return;
  playSynthTone(587.33, 880, 0.2, "sine", 0.08, 0);
}

function isUserAllowedInChannel(chan) {
  if (!chan || chan.id === "general" || chan.isDefault) return true;
  if (isAdminSession()) return true; // Admins have universal oversight across all channels
  const myCharId = activeCharId;
  const myUid = auth?.currentUser?.uid;
  const myName = getPlainTextFieldValue(document.getElementById("charName")).toLowerCase();
  const isDM = Boolean(activeDMRoomCode && activeDMRoomCode === (connectedCampaignRoom || activeDMRoomCode));

  if (chan.creatorId === myCharId || chan.creatorId === myUid) return true;
  if (isDM && Array.isArray(chan.allowedMembers) && chan.allowedMembers.includes("DM")) return true;

  if (Array.isArray(chan.allowedMembers)) {
    return chan.allowedMembers.some((m) => {
      if (m === myCharId || m === myUid) return true;
      if (myName && String(m).toLowerCase() === myName) return true;
      return false;
    });
  }
  return false;
}

function startPartyChatListener(roomCode) {
  if (!db || !roomCode) return;
  if (partyChatUnsubscribe) {
    partyChatUnsubscribe();
    partyChatUnsubscribe = null;
  }

  cachedChatMessages = [];
  renderPartyChatMessages();

  const titleEl = document.getElementById("floatingChatRoomTitle");
  const badgeEl = document.getElementById("floatingChatRoomBadge");
  const bottomBadge = document.getElementById("bottomChatRoomBadge");
  const myRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
  const isOverride = Boolean(activeChatRoomOverride && activeChatRoomOverride === roomCode && activeChatRoomOverride !== myRoom);

  if (titleEl) titleEl.textContent = isOverride ? `Party Chat: ${roomCode}` : `Party: ${roomCode}`;
  if (badgeEl) {
    badgeEl.textContent = isOverride ? `${roomCode} (ADMIN)` : roomCode;
    badgeEl.classList.toggle("admin-override", isOverride);
  }
  if (bottomBadge) bottomBadge.textContent = roomCode;

  partyChatUnsubscribe = db.collection("campaigns").doc(roomCode).collection("chat")
    .orderBy("timestamp", "asc")
    .limitToLast(120)
    .onSnapshot((snapshot) => {
      const messages = [];
      const discoveredChannels = {
        general: { id: "general", name: "general", isDefault: true, allowedMembers: [] }
      };

      snapshot.forEach((doc) => {
        const data = doc.data();
        const msg = { id: doc.id, ...data };
        messages.push(msg);

        // Detect dynamic custom channel definitions
        if (msg.type === "system" && msg.payload && msg.payload.action === "create_channel" && msg.payload.channel) {
          const ch = msg.payload.channel;
          if (ch && ch.id) {
            discoveredChannels[ch.id] = ch;
          }
        }
      });

      // Filter channels so each player/DM only sees channels they were invited to
      const visibleChannels = [];
      Object.values(discoveredChannels).forEach((chan) => {
        if (isUserAllowedInChannel(chan)) {
          visibleChannels.push(chan);
        }
      });
      partyChannels = visibleChannels;

      // Keep active channel valid
      if (!partyChannels.some((c) => c.id === activePartyChannelId)) {
        activePartyChannelId = "general";
      }

      // Check for incoming unread messages
      if (messages.length > cachedChatMessages.length && cachedChatMessages.length > 0) {
        const newest = messages[messages.length - 1];
        const msgChan = newest.channelId || newest.payload?.channelId || "general";
        const currentChannelObj = partyChannels.find((c) => c.id === msgChan);

        // Only notify if message is in a channel this user has access to and didn't send themselves
        if (currentChannelObj && newest.senderId !== activeCharId) {
          if (!isFloatingChatOpen || activePartyChannelId !== msgChan) {
            unreadChatCount++;
            unreadPerChannel[msgChan] = (unreadPerChannel[msgChan] || 0) + 1;
            playChatNotificationSound();
          }
        }
      }

      cachedChatMessages = messages;
      renderChatChannelsBar();
      renderPartyChatMessages();
      updateChatUnreadBadges();
    }, (err) => {
      console.warn("Party chat listener error:", err);
    });
}

function stopPartyChatListener() {
  if (partyChatUnsubscribe) {
    partyChatUnsubscribe();
    partyChatUnsubscribe = null;
  }
  cachedChatMessages = [];
  partyChannels = [{ id: "general", name: "general", isDefault: true, allowedMembers: [] }];
  activePartyChannelId = "general";
  unreadPerChannel = {};
  renderChatChannelsBar();
  renderPartyChatMessages();
  updateChatUnreadBadges();
}

function updateChatInputPlaceholder() {
  const input = document.getElementById("floatingChatInput");
  if (!input) return;
  const current = partyChannels.find((c) => c.id === activePartyChannelId) || partyChannels[0];
  const activeRoom = getActiveChatRoomCode();
  const isMasterAdmin = isAdminSession();
  const isAdminJoined = isMasterAdmin && (
    isJoinedViaAdminPanel ||
    Boolean(activeChatRoomOverride) ||
    (activeRoom && sessionStorage.getItem("admin_joined_room_" + activeRoom) === "true")
  );

  if (isAdminJoined) {
    input.placeholder = `Message #${current.name} as Admin [Dev]... (Enter to send)`;
  } else {
    input.placeholder = `Message #${current.name}... (Enter to send)`;
  }
}

function switchPartyChannel(chanId) {
  if (!partyChannels.some((c) => c.id === chanId)) return;
  activePartyChannelId = chanId;
  unreadPerChannel[chanId] = 0;

  renderChatChannelsBar();
  renderPartyChatMessages();
  updateChatUnreadBadges();

  const input = document.getElementById("floatingChatInput");
  if (input) {
    updateChatInputPlaceholder();
    input.focus();
  }
}

function renderChatChannelsBar() {
  const list = document.getElementById("chatChannelsList");
  const infoTag = document.getElementById("chatCurrentChannelTag");
  const infoPrivacy = document.getElementById("chatCurrentChannelPrivacy");
  if (!list) return;

  let channelsHtml = partyChannels.map((chan) => {
    const isActive = chan.id === activePartyChannelId;
    const isPrivate = !chan.isDefault && chan.id !== "general";
    const unread = unreadPerChannel[chan.id] || 0;
    return `
      <button type="button" class="chat-chan-pill ${isActive ? 'active' : ''}" data-chan-id="${escapeHtml(chan.id)}" title="${escapeHtml(chan.name)}">
        <span># ${escapeHtml(chan.name)}${isPrivate ? ' · Private' : ''}</span>
        ${unread > 0 && !isActive ? `<span class="chan-unread-dot"></span>` : ''}
      </button>
    `;
  }).join("");

  if (isAdminSession()) {
    channelsHtml += `
      <button type="button" class="chat-chan-pill admin-rooms-pill" id="adminQuickSwitchCampaignPill" title="Admin: Switch between campaign chats">
        <span>Other Campaigns ▾</span>
      </button>
    `;
  }

  list.innerHTML = channelsHtml;

  const current = partyChannels.find((c) => c.id === activePartyChannelId) || partyChannels[0];
  if (infoTag) infoTag.textContent = `# ${current.name}${current.isDefault ? '' : ' · Private'}`;
  if (infoPrivacy) {
    if (current.isDefault || current.id === "general") {
      infoPrivacy.textContent = "All Party";
    } else {
      const count = current.allowedMembers ? current.allowedMembers.length : 1;
      infoPrivacy.textContent = `Private (${count} invited)`;
    }
  }
}

function openCreateChannelModal() {
  const modal = document.getElementById("createChatModal");
  const list = document.getElementById("newChannelInviteList");
  const nameInput = document.getElementById("newChannelNameInput");
  if (!modal || !list) return;

  if (nameInput) nameInput.value = "";

  const isDM = Boolean(activeDMRoomCode && activeDMRoomCode === (connectedCampaignRoom || activeDMRoomCode));
  const myCharId = activeCharId;

  // Build members list to invite
  let membersHtml = "";

  // 1. The DM option
  membersHtml += `
    <label class="invitee-checkbox-row">
      <div class="invitee-info">
        <div class="invitee-avatar" style="background:var(--primary-red); color:#fff; font-weight:800;">DM</div>
        <div>
          <div class="invitee-name">Dungeon Master ${isDM ? "(You)" : ""}</div>
          <div class="invitee-role">Campaign Host</div>
        </div>
      </div>
      <input type="checkbox" name="channelInvitee" value="DM" ${isDM ? "checked disabled" : ""} />
    </label>
  `;

  // 2. All active room members (excluding DM to prevent duplicate or player DM)
  (cachedRoomMembers || []).forEach((m) => {
    if (!m) return;
    const mid = String(m.id || "");
    const mname = String(m.name || "");
    const mclass = String(m.charClass || "");
    if (mid === "dm_presence" || mid.startsWith("dm_") || mname === "Dungeon Master" || mclass === "DM" || m.isDM) {
      return;
    }
    const isMe = m.id === myCharId;
    membersHtml += `
      <label class="invitee-checkbox-row">
        <div class="invitee-info">
          ${m.avatar ? `<img src="${escapeHtml(m.avatar)}" class="invitee-avatar" />` : `<div class="invitee-avatar">${escapeHtml((m.name || "?").charAt(0).toUpperCase())}</div>`}
          <div>
            <div class="invitee-name">${escapeHtml(m.name || "Adventurer")} ${isMe ? "(You)" : ""}</div>
            <div class="invitee-role">Lvl ${m.level || 1} ${escapeHtml(m.charClass || "Hero")}</div>
          </div>
        </div>
        <input type="checkbox" name="channelInvitee" value="${escapeHtml(m.id)}" data-name="${escapeHtml(m.name || '')}" ${isMe ? "checked disabled" : ""} />
      </label>
    `;
  });

  list.innerHTML = membersHtml;
  modal.style.display = "flex";
  modal.classList.add("open");
  if (nameInput) setTimeout(() => nameInput.focus(), 50);
}

function closeCreateChannelModal() {
  const modal = document.getElementById("createChatModal");
  if (modal) {
    modal.style.display = "none";
    modal.classList.remove("open");
  }
}

async function confirmCreateChannel() {
  const nameInput = document.getElementById("newChannelNameInput");
  const rawName = nameInput?.value?.trim() || "";
  const cleanName = rawName.toLowerCase().replace(/[^a-z0-9_-]/g, "");

  if (!cleanName || cleanName.length < 2) {
    showStatus("Please enter a valid chat name (at least 2 letters, numbers, or dashes).", 3500);
    return;
  }

  const isDM = Boolean(activeDMRoomCode && activeDMRoomCode === (connectedCampaignRoom || activeDMRoomCode));
  const myId = activeCharId || auth?.currentUser?.uid || "anon";
  const myName = isDM ? "Dungeon Master" : (getPlainTextFieldValue(document.getElementById("charName")) || "Adventurer");

  const selectedMembers = [myId];
  if (isDM && !selectedMembers.includes("DM")) selectedMembers.push("DM");

  document.querySelectorAll('input[name="channelInvitee"]:checked').forEach((cb) => {
    const val = cb.value;
    if (val && !selectedMembers.includes(val)) {
      selectedMembers.push(val);
    }
    const charNameVal = cb.getAttribute("data-name");
    if (charNameVal && !selectedMembers.includes(charNameVal)) {
      selectedMembers.push(charNameVal);
    }
  });

  const channelId = "chan_" + Date.now();
  const channelObj = {
    id: channelId,
    name: cleanName,
    creatorId: myId,
    creatorName: myName,
    allowedMembers: selectedMembers,
    createdAt: Date.now()
  };

  closeCreateChannelModal();

  // Send channel creation event via system message (compliant with Firestore security rules)
  await sendPartyChatMessage(
    `Created private chat #${cleanName}`,
    "system",
    { action: "create_channel", channel: channelObj, channelId: channelId }
  );

  activePartyChannelId = channelId;
  showStatus(`Created chat #${cleanName}!`);
}

async function sendPartyChatMessage(text, type = "chat", payload = null) {
  const activeRoom = getActiveChatRoomCode();
  if (!db || !activeRoom) {
    showStatus("Not connected to a party room.");
    return;
  }

  const cleanText = text.trim();
  if (!cleanText && type === "chat") return;

  await ensureAuthenticated();
  const isDM = Boolean(activeDMRoomCode && activeDMRoomCode === activeRoom);
  const isMasterAdmin = isAdminSession();
  const isAdminJoined = isMasterAdmin && (
    isJoinedViaAdminPanel ||
    Boolean(activeChatRoomOverride) ||
    (activeRoom && sessionStorage.getItem("admin_joined_room_" + activeRoom) === "true")
  );

  let senderName = isDM ? "Dungeon Master" : (getPlainTextFieldValue(document.getElementById("charName")) || "Adventurer");
  let senderId = activeCharId || auth?.currentUser?.uid || "anon";
  let senderRole = isDM ? "dm" : "player";
  let isDev = false;

  // When a chat is joined through the admin panel: name is "Admin" and role is "dev"
  if (isAdminJoined) {
    senderName = "Admin";
    senderRole = "dev";
    isDev = true;
    senderId = "admin_" + (auth?.currentUser?.uid || "root");
  }

  const targetChannelId = (payload && payload.channelId) || activePartyChannelId || "general";

  const messageDoc = {
    senderId: senderId,
    senderName: senderName,
    senderRole: senderRole,
    isDev: isDev,
    isDM: isDM && !isDev,
    type: type,
    text: cleanText,
    channelId: targetChannelId,
    payload: {
      ...(payload || {}),
      channelId: targetChannelId
    },
    timestamp: Date.now()
  };

  try {
    await db.collection("campaigns").doc(activeRoom).collection("chat").add(messageDoc);
  } catch (err) {
    console.error("Failed to send party chat message:", err);
    showStatus("Could not send chat message.");
  }
}

function renderPartyChatMessages() {
  const floatContainer = document.getElementById("floatingChatMessages");
  if (!floatContainer) return;

  // Filter messages belonging to the currently selected channel AND permissions
  const currentChan = partyChannels.find((c) => c.id === activePartyChannelId) || partyChannels[0];
  const channelMsgs = cachedChatMessages.filter((msg) => {
    const msgChan = msg.channelId || msg.payload?.channelId || "general";
    const inChan = activePartyChannelId === "general"
      ? (msgChan === "general" || !msg.channelId)
      : (msgChan === activePartyChannelId);
    if (!inChan) return false;

    // Handout targeting and claim status filter
    if (msg.type === "handout" && msg.payload) {
      if (isAdminSession()) return true; // Admins overseeing a campaign see all handouts
      const h = msg.payload;
      // 1. Only specified recipient (or DM/author) can see targeted handouts
      if (!canISeeHandout(h)) return false;

      // 2. If handout is fully claimed, the chat message disappears!
      const liveH = partyRoomHandouts.find((ph) => ph.id === h.id) || h;
      if (isHandoutFullyClaimed(liveH)) return false;
    }

    return true;
  });

  if (!channelMsgs || channelMsgs.length === 0) {
    let emptyHint = "Waiting for messages... Type below to start chatting!";
    if (currentChan && currentChan.id !== "general") {
      emptyHint = `This is the start of #${currentChan.name}. Only invited members can read or send messages here.`;
    }
    floatContainer.innerHTML = `<div class="chat-empty-hint">${escapeHtml(emptyHint)}</div>`;
    return;
  }

  const html = channelMsgs.map((msg) => {
    const isDevMsg = msg.isDev === true ||
                     msg.senderRole === "dev" ||
                     msg.role === "dev" ||
                     msg.senderId === "master_admin" ||
                     (msg.senderId && String(msg.senderId).startsWith("admin_")) ||
                     msg.senderName === "Admin" ||
                     (msg.senderName && String(msg.senderName).toLowerCase() === "admin");

    const isSystemMsg = !isDevMsg && (
                        msg.type === "system" ||
                        msg.senderId === "system" ||
                        (msg.senderName && (msg.senderName.includes("System") || msg.senderName.includes("Maintenance") || msg.senderName.includes("Decree"))));

    const isMe = msg.senderId === activeCharId || (isAdminSession() && (isDevMsg || msg.senderId === "system"));
    const timeStr = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "";
    let contentHtml = `<div class="chat-msg-text">${escapeHtml(msg.text)}</div>`;

    if (msg.type === "roll" && msg.payload) {
      contentHtml += `
        <div class="chat-roll-card">
          <span class="chat-roll-desc">Roll: ${escapeHtml(msg.payload.desc || "Roll")} — ${escapeHtml(msg.payload.formula || "")}</span>
          <span class="chat-roll-total">${escapeHtml(String(msg.payload.total || 0))}</span>
        </div>
      `;
    } else if (msg.type === "handout" && msg.payload) {
      const h = partyRoomHandouts.find((ph) => ph.id === msg.payload.id) || msg.payload;
      let claimBtn = "";
      const isClaimed = myClaimedHandoutIds.includes(h.id);
      const canClaim = canIClaimHandout(h);
      const fullyClaimed = isHandoutFullyClaimed(h);
      const myCount = myClaimedHandoutIds.filter((id) => id === h.id).length;

      if (h.type === "weapon") {
        if (canClaim) {
          claimBtn = `<button type="button" class="btn btn-xs btn-primary claim-weapon-btn u-ml-auto" data-id="${escapeHtml(h.id || '')}">Claim Weapon</button>`;
        } else if (fullyClaimed) {
          claimBtn = `<span class="claimed-badge u-ml-auto u-muted-75">${myCount > 0 ? 'In Arsenal' : 'Claimed'}</span>`;
        } else if (isClaimed) {
          claimBtn = `<span class="claimed-badge u-ml-auto">In Arsenal</span>`;
        }
      } else if (h.type === "item") {
        const maxClaims = parseInt(h.maxClaims, 10) || 1;
        const currentClaimed = parseInt(h.claimedCount, 10) || 0;
        const left = Math.max(0, maxClaims - currentClaimed);

        if (canClaim && left > 0) {
          const myBadge = myCount > 0 ? `<span class="claimed-badge u-bag-badge">Bag: ${myCount}</span>` : "";
          claimBtn = `
            <div class="u-flex-inline-gap">
              ${myBadge}
              <button type="button" class="btn btn-xs btn-primary claim-item-btn" data-id="${escapeHtml(h.id || '')}">Claim</button>
            </div>
          `;
        } else if (fullyClaimed) {
          claimBtn = `<span class="claimed-badge u-ml-auto u-muted-75">${myCount > 0 ? `Claimed (${myCount})` : 'All Claimed'}</span>`;
        } else if (isClaimed) {
          claimBtn = `<span class="claimed-badge u-ml-auto">Claimed (${myCount})</span>`;
        }
      } else if (h.type === "coin") {
        if (canClaim) {
          claimBtn = `<button type="button" class="btn btn-xs btn-primary claim-coins-btn u-ml-auto" data-id="${escapeHtml(h.id || '')}">Claim Coins</button>`;
        } else if (fullyClaimed || isClaimed) {
          claimBtn = `<span class="claimed-badge u-ml-auto">Claimed</span>`;
        }
      }

      let recipientBadge = "";
      if (h.recipient && h.recipient !== "all") {
        recipientBadge = `<span class="tag-pill u-recipient-pill">For: ${escapeHtml(h.recipient)}</span>`;
      }

      contentHtml += `
        <div class="chat-roll-card u-chat-handout-card">
          <span class="chat-roll-desc"><strong>${escapeHtml(h.title || "Handout")}</strong></span>
          ${recipientBadge}
          ${claimBtn}
          <button type="button" class="btn btn-xs btn-outline open-shared-handout-btn" data-handout-id="${escapeHtml(h.id || '')}">View</button>
        </div>
      `;
    }

    let roleTag = "";
    if (isDevMsg) {
      roleTag = `<span class="chat-sender-role chat-sender-role-dev">Dev</span>`;
    } else if (isSystemMsg) {
      roleTag = `<span class="chat-sender-role chat-sender-role-system">SYSTEM</span>`;
    } else if (msg.isDM) {
      roleTag = `<span class="chat-sender-role">DM</span>`;
    }

    const senderDisplayName = isDevMsg ? "Admin" : (msg.senderName || (isSystemMsg ? "System" : "Adventurer"));

    return `
      <div class="chat-message-row ${isMe ? 'is-me' : ''} ${isDevMsg ? 'is-dev' : (isSystemMsg ? 'is-system' : (msg.isDM ? 'is-dm' : ''))}">
        <div class="chat-msg-header">
          <div class="chat-sender-info">
            <span class="chat-sender-name">${escapeHtml(senderDisplayName)}</span>
            ${roleTag}
          </div>
          <span class="chat-timestamp">${timeStr}</span>
        </div>
        ${contentHtml}
      </div>
    `;
  }).join("");

  floatContainer.innerHTML = html;
  floatContainer.scrollTop = floatContainer.scrollHeight;
}

function updateChatUnreadBadges() {
  const bottomBadge = document.getElementById("bottomChatUnreadBadge");
  const dockBadge = document.getElementById("dockChatBadge");

  [bottomBadge, dockBadge].forEach((b) => {
    if (b) {
      if (unreadChatCount > 0) {
        b.textContent = unreadChatCount;
        b.style.display = "inline-flex";
      } else {
        b.style.display = "none";
      }
    }
  });

  // Re-render channel pills so dots reflect unread count
  renderChatChannelsBar();
}

function toggleFloatingPartyChat(forceOpen = null) {
  const panel = document.getElementById("floatingPartyChat");
  if (!panel) return;

  if (forceOpen === false || (forceOpen === null && isElVisible(panel))) {
    panel.style.display = "none";
    isFloatingChatOpen = false;
    const bottomChatBtn = document.getElementById("bottomLeftPartyChatBtn");
    if (bottomChatBtn) bottomChatBtn.classList.remove("active");
    return;
  }

  const activeRoom = getActiveChatRoomCode();
  const isMasterAdmin = isAdminSession();

  if (!activeRoom) {
    if (isMasterAdmin) {
      openAdminChatWithoutRoom();
      return;
    }
    showStatus("Connect to a party room first to chat!");
    openPartyModal();
    return;
  }

  isFloatingChatOpen = true;

  if (isFloatingChatOpen) {
    panel.style.display = "flex";
    clampFloatingChatToBounds();
    unreadChatCount = 0;
    unreadPerChannel[activePartyChannelId] = 0;
    updateChatUnreadBadges();
    updateAdminChatBarUI();
    updateChatInputPlaceholder();
    const input = document.getElementById("floatingChatInput");
    if (input) setTimeout(() => input.focus(), 50);
    const msgs = document.getElementById("floatingChatMessages");
    if (msgs) setTimeout(() => { msgs.scrollTop = msgs.scrollHeight; }, 50);
  } else {
    panel.style.display = "none";
  }

  const bottomChatBtn = document.getElementById("bottomLeftPartyChatBtn");
  if (bottomChatBtn) {
    bottomChatBtn.classList.toggle("active", isFloatingChatOpen);
  }
}

let preExpandedChatSize = null;

function toggleFloatingChatExpanded() {
  const panel = document.getElementById("floatingPartyChat");
  const expandBtn = document.getElementById("floatingChatExpandBtn");
  if (!panel) return;

  const willBeExpanded = !panel.classList.contains("expanded");

  if (willBeExpanded) {
    preExpandedChatSize = {
      width: panel.style.width,
      height: panel.style.height
    };
    panel.classList.add("expanded");
  } else {
    panel.classList.remove("expanded");
    if (preExpandedChatSize) {
      if (preExpandedChatSize.width) panel.style.width = preExpandedChatSize.width;
      if (preExpandedChatSize.height) panel.style.height = preExpandedChatSize.height;
    }
  }

  if (expandBtn) {
    const expandIcon = expandBtn.querySelector(".expand-icon");
    const compressIcon = expandBtn.querySelector(".compress-icon");
    if (expandIcon && compressIcon) {
      expandIcon.style.display = willBeExpanded ? "none" : "block";
      compressIcon.style.display = willBeExpanded ? "block" : "none";
    }
    const label = willBeExpanded ? "Restore Chat Size" : "Expand / Maximize Chat";
    expandBtn.setAttribute("title", label);
    expandBtn.setAttribute("aria-label", label);
  }

  clampFloatingChatToBounds();

  const msgs = document.getElementById("floatingChatMessages");
  if (msgs) setTimeout(() => { msgs.scrollTop = msgs.scrollHeight; }, 60);
}

function clampFloatingChatToBounds() {
  const panel = document.getElementById("floatingPartyChat");
  if (!isElVisible(panel)) return;
  const rect = panel.getBoundingClientRect();
  const maxLeft = Math.max(0, window.innerWidth - rect.width);
  const maxTop = Math.max(0, window.innerHeight - 50);

  if (panel.style.top && panel.style.top !== "auto") {
    let curLeft = parseFloat(panel.style.left) || rect.left;
    let curTop = parseFloat(panel.style.top) || rect.top;
    if (curLeft > maxLeft) curLeft = maxLeft;
    if (curLeft < 0) curLeft = 0;
    if (curTop > maxTop) curTop = maxTop;
    if (curTop < 0) curTop = 0;
    panel.style.left = `${curLeft}px`;
    panel.style.top = `${curTop}px`;
  }
}

function shareLastRollToPartyChat() {
  if (!lastBroadcastRoll) {
    showStatus("No recent roll to share. Roll some dice first!");
    return;
  }
  const text = `Rolled ${lastBroadcastRoll.desc} = ${lastBroadcastRoll.total}`;
  sendPartyChatMessage(text, "roll", lastBroadcastRoll);
  showStatus("Shared roll to chat!");
}

/* ==========================================================================
   ADMIN PURGED CAMPAIGN ROOMS REGISTRY
   ========================================================================== */

const ADMIN_PURGED_ROOMS_KEY = "codex_admin_purged_rooms";

function getPurgedRooms() {
  try {
    const raw = localStorage.getItem(ADMIN_PURGED_ROOMS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr.map((r) => String(r || "").trim().toUpperCase()).filter(Boolean) : []);
  } catch (e) {
    return new Set();
  }
}

function addPurgedRoom(code) {
  if (!code) return;
  const clean = code.trim().toUpperCase();
  const set = getPurgedRooms();
  set.add(clean);
  try {
    localStorage.setItem(ADMIN_PURGED_ROOMS_KEY, JSON.stringify(Array.from(set)));
  } catch (e) {}
}

async function syncPurgedRoomsToCloud(code) {
  if (!db || !code) return;
  const clean = code.trim().toUpperCase();
  try {
    const ref = db.collection("campaigns").doc("CODEX_GLOBAL_SYSTEM").collection("handouts").doc("purged_campaigns");
    const snap = await ref.get().catch(() => null);
    let list = [];
    if (snap && snap.exists) {
      try {
        const d = snap.data();
        list = JSON.parse(d.content || "[]");
      } catch (err) {}
    }
    if (!Array.isArray(list)) list = [];
    if (!list.includes(clean)) list.push(clean);
    if (list.length > 250) list = list.slice(list.length - 250);

    await ref.set({
      id: "purged_campaigns",
      title: "Purged Campaigns Registry",
      type: "system",
      author: "Admin",
      content: JSON.stringify(list),
      isShared: true,
      updatedAt: Date.now()
    }, { merge: true }).catch(() => {});
  } catch (e) {}
}

/* ==========================================================================
   ADMIN PARTY CHAT CAMPAIGN SWITCHER & MONITOR
   ========================================================================== */

async function getAdminActiveCampaignRoomsList() {
  const roomSet = new Set();

  // 1. Current rooms
  if (connectedCampaignRoom) roomSet.add(connectedCampaignRoom.trim().toUpperCase());
  if (activeDMRoomCode) roomSet.add(activeDMRoomCode.trim().toUpperCase());
  if (activeChatRoomOverride) roomSet.add(activeChatRoomOverride.trim().toUpperCase());

  // 2. Local created and recent rooms
  getCreatedRooms().forEach((r) => roomSet.add(r.trim().toUpperCase()));
  getRecentRooms().forEach((r) => roomSet.add(r.trim().toUpperCase()));

  // 2b. Live presence sessions (in case a room has active members without a parent doc)
  if (Array.isArray(adminActivePresenceSessions)) {
    adminActivePresenceSessions.forEach((s) => {
      if (s && s.activeRoom && s.activeRoom !== "Solo / Offline") {
        roomSet.add(String(s.activeRoom).trim().toUpperCase());
      }
    });
  }

  // 3. Firestore query if admin
  if (db && isAdminSession()) {
    try {
      const snap = await db.collection("campaigns").limit(50).get();
      snap.forEach((doc) => {
        const id = doc.id;
        if (id && !id.startsWith("__") && id !== "CODEX_PRESENCE" && id !== "CODEX_GLOBAL_SYSTEM" && id !== "GLOBAL_PRESENCE" && id !== "GLOBAL_SYSTEM") {
          roomSet.add(id.trim().toUpperCase());
        }
      });
    } catch (err) {
      console.warn("getAdminActiveCampaignRoomsList query error:", err);
    }

    if (!adminActivePresenceSessions || adminActivePresenceSessions.length === 0) {
      try {
        const presSnap = await db.collection("campaigns").doc("CODEX_PRESENCE").collection("members").get();
        const activeCutoff = Date.now() - (3.5 * 60 * 1000);
        presSnap.forEach((doc) => {
          const data = doc.data();
          if (data && (data.updatedAt || 0) >= activeCutoff && data.charBackground) {
            const room = String(data.charBackground).replace(/^Party:\s*/, "").trim().toUpperCase();
            if (room && room !== "SOLO / OFFLINE") roomSet.add(room);
          }
        });
      } catch (err) {}
    }
  }

  // Filter out any purged rooms
  const purged = getPurgedRooms();
  purged.forEach((code) => roomSet.delete(code));

  return Array.from(roomSet).filter(Boolean);
}

function switchAdminChatRoom(roomCode) {
  if (!roomCode) return;
  const targetCode = roomCode.trim().toUpperCase();
  const myRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();

  isJoinedViaAdminPanel = true;
  try { sessionStorage.setItem("admin_joined_room_" + targetCode, "true"); } catch (err) {}

  if (myRoom && targetCode === myRoom) {
    activeChatRoomOverride = null;
  } else {
    activeChatRoomOverride = targetCode;
  }

  // Stealth Spectator Mode:
  // When joining/monitoring a chat through the admin panel, the admin must NOT notify the room owner
  // and must NOT be shown or registered as a player in the party.
  // Silently remove any admin character document from the members subcollection so admin never appears in the party dock.
  if (db && activeCharId && isAdminSession()) {
    try {
      db.collection("campaigns").doc(targetCode).collection("members").doc(activeCharId).delete().catch(() => {});
    } catch (e) {}
  }

  startPartyChatListener(targetCode);
  updateAdminChatBarUI();
  updatePartyStatusUI();
  updateChatInputPlaceholder();
  showStatus(`Admin: Switched party chat to campaign "${targetCode}"`);
}

function returnToMyAdminPartyRoom() {
  activeChatRoomOverride = null;
  isJoinedViaAdminPanel = false;
  const myRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
  if (myRoom) {
    try { sessionStorage.removeItem("admin_joined_room_" + myRoom); } catch (err) {}
    startPartyChatListener(myRoom);
    showStatus(`Returned to your campaign room "${myRoom}"`);
  } else {
    updateAdminChatBarUI();
  }
  updateAdminChatBarUI();
  updatePartyStatusUI();
  updateChatInputPlaceholder();
}

async function openAdminChatWithoutRoom() {
  const panel = document.getElementById("floatingPartyChat");
  if (!panel) return;

  isJoinedViaAdminPanel = true;
  isFloatingChatOpen = true;
  panel.style.display = "flex";
  clampFloatingChatToBounds();

  const bottomChatBtn = document.getElementById("bottomLeftPartyChatBtn");
  if (bottomChatBtn) bottomChatBtn.classList.add("active");

  const adminBar = document.getElementById("adminChatCampaignBar");
  if (adminBar) adminBar.style.display = "flex";

  unreadChatCount = 0;
  unreadPerChannel[activePartyChannelId] = 0;
  updateChatUnreadBadges();

  const rooms = await getAdminActiveCampaignRoomsList();
  await updateAdminChatBarUI();
  updateChatInputPlaceholder();

  const floatContainer = document.getElementById("floatingChatMessages");
  if (floatContainer) {
    floatContainer.innerHTML = rooms.length > 0
      ? `<div class="chat-empty-state">Select an active campaign chat from the dropdown above to view messages.</div>`
      : `<div class="chat-empty-state">No active campaign chats found right now. Click Refresh above or select <strong>Custom Room Code...</strong> to open a room.</div>`;
  }
}

async function updateAdminChatBarUI() {
  const bar = document.getElementById("adminChatCampaignBar");
  const select = document.getElementById("adminChatCampaignSelect");
  const myRoomBtn = document.getElementById("adminChatMyRoomBtn");
  const badgeEl = document.getElementById("floatingChatRoomBadge");
  const titleEl = document.getElementById("floatingChatRoomTitle");
  if (!bar || !select) return;

  if (!isAdminSession()) {
    bar.style.display = "none";
    if (badgeEl) badgeEl.classList.remove("admin-override");
    return;
  }

  bar.style.display = "flex";

  const myRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
  const currentRoom = (activeChatRoomOverride || myRoom || "").trim().toUpperCase();

  // Populate options
  const rooms = await getAdminActiveCampaignRoomsList();

  let optionsHtml = "";
  if (myRoom) {
    optionsHtml += `<option value="${escapeHtml(myRoom)}">My Room (${escapeHtml(myRoom)})</option>`;
  } else if (!currentRoom) {
    optionsHtml += rooms.length > 0
      ? `<option value="" selected>Select an active chat...</option>`
      : `<option value="" selected>No active chats</option>`;
  }

  rooms.forEach((r) => {
    if (r !== myRoom) {
      optionsHtml += `<option value="${escapeHtml(r)}">Campaign: ${escapeHtml(r)}</option>`;
    }
  });

  optionsHtml += `<option value="__custom__">Custom Room Code...</option>`;

  select.innerHTML = optionsHtml;
  if (currentRoom) {
    select.value = currentRoom;
  }

  // Toggle "My Room" button and titles
  if (myRoom && activeChatRoomOverride && activeChatRoomOverride !== myRoom) {
    if (myRoomBtn) {
      myRoomBtn.style.display = "inline-flex";
      myRoomBtn.textContent = `My Room (${myRoom})`;
    }
    if (badgeEl) {
      badgeEl.textContent = `${activeChatRoomOverride} (ADMIN)`;
      badgeEl.classList.add("admin-override");
    }
    if (titleEl) {
      titleEl.textContent = `Party Chat: ${activeChatRoomOverride}`;
    }
  } else {
    if (myRoomBtn) myRoomBtn.style.display = "none";
    if (badgeEl) {
      badgeEl.classList.remove("admin-override");
      if (currentRoom) badgeEl.textContent = currentRoom;
    }
    if (titleEl) {
      titleEl.textContent = currentRoom ? `Party: ${currentRoom}` : "Party Chat";
    }
  }
}

function initAdminChatSwitcherListeners() {
  const select = document.getElementById("adminChatCampaignSelect");
  if (select) {
    select.addEventListener("change", async (e) => {
      const val = e.target.value;
      if (val === "__custom__") {
        const custom = await openConfirmModalAsync({
          title: "Join Admin Chat",
          message: "Enter Campaign Room Code to open chat:",
          confirmLabel: "Open Chat",
          inputPlaceholder: "e.g. REALM-4200"
        });
        if (custom && typeof custom === "string" && custom.trim()) {
          switchAdminChatRoom(custom.trim().toUpperCase());
        } else {
          updateAdminChatBarUI();
        }
      } else if (val) {
        switchAdminChatRoom(val);
      }
    });
  }

  const refreshBtn = document.getElementById("adminChatRefreshRoomsBtn");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", async () => {
      refreshBtn.classList.add("codex-spin-icon");
      await updateAdminChatBarUI();
      setTimeout(() => refreshBtn.classList.remove("codex-spin-icon"), 400);
      showStatus("Refreshed campaign rooms list!");
    });
  }

  const myRoomBtn = document.getElementById("adminChatMyRoomBtn");
  if (myRoomBtn) {
    myRoomBtn.addEventListener("click", () => {
      returnToMyAdminPartyRoom();
    });
  }
}

/* ==========================================================================
   PARTY HANDOUTS & CLUES SYSTEM
   ========================================================================== */

function canISeeHandout(h) {
  if (!h) return false;
  const activeRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
  if (!activeRoom) return false; // Handouts only belong to active party rooms
  const isDM = Boolean(activeDMRoomCode && activeDMRoomCode === activeRoom);
  if (isDM) return true;

  if (h.authorUid && auth?.currentUser?.uid && h.authorUid === auth.currentUser.uid) return true;

  const rec = (h.recipient || "all").trim().toLowerCase();
  if (rec === "all" || rec === "") return true;

  const curCharName = getPlainTextFieldValue(document.getElementById("charName")).toLowerCase();
  const roster = getRoster();
  const activeRosterName = (roster[activeCharId]?.name || "").trim().toLowerCase();

  if (rec === curCharName || (activeRosterName && rec === activeRosterName)) return true;
  if (h.recipientId && activeCharId && h.recipientId === activeCharId) return true;

  return false;
}

function isHandoutFullyClaimed(h) {
  if (!h) return false;
  const maxClaims = parseInt(h.maxClaims, 10) || 1;
  const claimedCount = parseInt(h.claimedCount, 10) || (Array.isArray(h.claimedBy) ? h.claimedBy.length : 0);
  return claimedCount >= maxClaims;
}

function canIClaimHandout(h) {
  if (!h) return false;
  const activeRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
  if (!activeRoom) return false;
  if (!canISeeHandout(h)) return false;

  const isDM = Boolean(activeDMRoomCode && activeDMRoomCode === activeRoom);
  if (isDM) return false;

  // Handout can be claimed by eligible players as long as remaining copies exist
  if (isHandoutFullyClaimed(h)) return false;

  return true;
}

function canIEditOrDeleteHandout(h) {
  if (!h) return false;
  const activeRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
  if (!activeRoom) return false;
  const isDM = Boolean(activeDMRoomCode && activeDMRoomCode === activeRoom);
  if (isDM) return true;
  if (h.authorUid && auth?.currentUser?.uid && h.authorUid === auth.currentUser.uid) return true;
  return false;
}

function renderHandoutsGrid() {
  const grid = document.getElementById("handoutsGrid");
  const countBadge = document.getElementById("handoutsCountBadge");
  if (!grid) return;

  const activeRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();

  // If not currently connected to any party room, do NOT show party handouts
  if (!activeRoom) {
    if (countBadge) countBadge.textContent = "0";
    grid.innerHTML = `
      <div class="handout-empty-state">
        <div class="handout-empty-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"></path><path d="M8 7h8M8 11h6"></path></svg>
        </div>
        <div class="handout-empty-title">No Active Party Connected</div>
        <div class="handout-empty-desc">Connect to a campaign room or host as Dungeon Master to view, claim, and distribute live party handouts, loot, and quest clues.</div>
        <button type="button" class="btn btn-primary btn-sm u-mt-xs" id="handoutsConnectPartyBtn">
          Join or Host Party
        </button>
      </div>
    `;
    return;
  }

  // When in a party: Only show handouts belonging to the active party room (filter out system documents)
  const roomHandouts = partyRoomHandouts.filter((h) => h && h.id !== "global_notice" && h.id !== "owlbear_vtt" && h.id !== "owlbear_vtt_state" && h.type !== "system");

  // Only handouts the current player is allowed to see
  const visibleHandouts = roomHandouts.filter((h) => canISeeHandout(h));

  if (countBadge) countBadge.textContent = visibleHandouts.length;

  const searchInput = document.getElementById("handoutSearchInput");
  const searchQ = (searchInput?.value || "").trim().toLowerCase();

  let filtered = activeHandoutFilter === "all"
    ? visibleHandouts
    : visibleHandouts.filter((h) => {
        const t = (h.type || "letter").toLowerCase();
        if (activeHandoutFilter === "weapon") return t === "weapon";
        if (activeHandoutFilter === "item") return t === "item";
        if (activeHandoutFilter === "coin") return t === "coin";
        if (activeHandoutFilter === "letter") return t === "letter" || t === "note" || t === "contract" || t === "map" || t === "clue" || t === "bounty";
        return t === activeHandoutFilter;
      });

  if (searchQ) {
    filtered = filtered.filter((h) => {
      const title = (h.title || "").toLowerCase();
      const content = (h.content || "").toLowerCase();
      const author = (h.author || "").toLowerCase();
      const wpn = h.weapon || h.item || {};
      const wpnName = (wpn.name || "").toLowerCase();
      const wpnDmg = (wpn.dmg || "").toLowerCase();
      const wpnType = (wpn.type || "").toLowerCase();
      const wpnNotes = (wpn.notes || "").toLowerCase();
      return title.includes(searchQ) || content.includes(searchQ) || author.includes(searchQ) ||
             wpnName.includes(searchQ) || wpnDmg.includes(searchQ) || wpnType.includes(searchQ) || wpnNotes.includes(searchQ);
    });
  }

  if (filtered.length === 0) {
    const isSearch = Boolean(searchQ);
    grid.innerHTML = `
      <div class="handout-empty-state">
        <div class="handout-empty-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line><circle cx="12" cy="14" r="2.5"></circle></svg>
        </div>
        <div class="handout-empty-title">${isSearch ? `No handouts match "${escapeHtml(searchQ)}"` : "No handouts yet in this category"}</div>
        <div class="handout-empty-desc">${isSearch ? "Try adjusting your search terms or clearing the search bar." : "Award weapons, magic items, treasure coins, or secret clues directly to your adventuring party."}</div>
        ${!isSearch ? `
          <div class="handout-empty-actions">
            <button type="button" class="btn btn-primary btn-xs" onclick="openHandoutEditor('weapon')">Add Weapon</button>
            <button type="button" class="btn btn-outline btn-xs" onclick="openHandoutEditor('item')">Add Item</button>
            <button type="button" class="btn btn-outline btn-xs" onclick="openHandoutEditor('coin')">Distribute Coins</button>
          </div>
        ` : `<button type="button" class="btn btn-outline btn-xs" onclick="document.getElementById('handoutSearchInput').value=''; renderHandoutsGrid();">Clear Search</button>`}
      </div>
    `;
    return;
  }

  const typeIcons = {
    weapon: "Weapon",
    item: "Item Loot",
    coin: "Coins",
    letter: "Lore & Notes",
    bounty: "Bounty",
    clue: "Clue",
    map: "Map",
    contract: "Contract",
    note: "Note"
  };

  grid.innerHTML = filtered.map((h) => {
    const typeLabel = typeIcons[h.type] || "Handout";
    const authorStr = h.author ? `By ${escapeHtml(h.author)}` : "Author Unknown";
    const dateStr = h.date ? escapeHtml(h.date) : "Undated";
    const isShared = Boolean(h.isShared);
    const isClaimed = myClaimedHandoutIds.includes(h.id);
    const fullyClaimed = isHandoutFullyClaimed(h);
    const canClaim = canIClaimHandout(h);
    const canManage = canIEditOrDeleteHandout(h);

    let badgeClass = "badge-lore";
    if (h.type === "weapon") badgeClass = "badge-weapon";
    else if (h.type === "item") badgeClass = "badge-item";
    else if (h.type === "coin") badgeClass = "badge-coin";

    let snippet = h.content || "";
    let weaponStatHtml = "";
    if (h.type === "weapon" && (h.item || h.weapon)) {
      const w = h.weapon || h.item;
      const parts = [];
      if (w.dmg) parts.push(`Dmg: ${w.dmg}`);
      if (w.type || w.atk) parts.push(`Type: ${w.type || w.atk}`);
      if (parts.length > 0) {
        weaponStatHtml = `<div class="handout-weapon-stat-pill">${escapeHtml(parts.join(" • "))}</div>`;
      }
      snippet = [w.notes, h.content].filter(Boolean).join(" — ");
      if (!snippet) snippet = "Arsenal Weapon";
    } else if (h.type === "item" && h.item) {
      snippet = `Item: ${h.item.name} (x${h.item.qty || 1}${h.item.weight ? `, ${h.item.weight} lbs` : ""}) ${h.content ? `— ${h.content}` : ""}`;
    } else if (h.type === "coin" && h.coins) {
      const parts = [];
      if (h.coins.pp) parts.push(`${h.coins.pp} PP`);
      if (h.coins.gp) parts.push(`${h.coins.gp} GP`);
      if (h.coins.ep) parts.push(`${h.coins.ep} EP`);
      if (h.coins.sp) parts.push(`${h.coins.sp} SP`);
      if (h.coins.cp) parts.push(`${h.coins.cp} CP`);
      snippet = `Treasure: ${parts.join(", ")} ${h.content ? `— ${h.content}` : ""}`;
    }

    let claimActionHtml = "";
    const myCount = myClaimedHandoutIds.filter((id) => id === h.id).length;
    if (h.type === "weapon") {
      if (canClaim) {
        claimActionHtml = `<button type="button" class="btn btn-xs btn-primary claim-weapon-btn" data-id="${escapeHtml(h.id)}">Claim</button>`;
      } else if (fullyClaimed) {
        claimActionHtml = `<span class="claimed-badge" style="opacity: 0.65;">${myCount > 0 ? 'In Arsenal' : 'Claimed'}</span>`;
      } else if (isClaimed) {
        claimActionHtml = `<span class="claimed-badge">In Arsenal</span>`;
      }
    } else if (h.type === "item" || h.type === "coin") {
      const btnClass = h.type === "item" ? "claim-item-btn" : "claim-coins-btn";
      const maxClaims = parseInt(h.maxClaims, 10) || 1;
      const claimedCount = parseInt(h.claimedCount, 10) || 0;
      const left = Math.max(0, maxClaims - claimedCount);

      if (canClaim && left > 0) {
        claimActionHtml = `
          <div style="display:inline-flex; align-items:center; gap:0.35rem;">
            ${myCount > 0 ? `<span class="claimed-badge" style="font-size:0.65rem; padding:0.1rem 0.35rem;">Bag: ${myCount}</span>` : ''}
            <button type="button" class="btn btn-xs btn-primary ${btnClass}" data-id="${escapeHtml(h.id)}">Claim</button>
          </div>
        `;
      } else if (fullyClaimed) {
        claimActionHtml = `<span class="claimed-badge" style="opacity: 0.65;">${myCount > 0 ? `Claimed (${myCount})` : 'All Claimed'}</span>`;
      } else if (isClaimed) {
        claimActionHtml = `<span class="claimed-badge">Claimed (${myCount})</span>`;
      }
    }

    let recipientBadge = "";
    if (h.recipient && h.recipient !== "all") {
      recipientBadge = `<span class="tag-pill" style="color:#60a5fa; border-color: rgba(96,165,250,0.3);">${escapeHtml(h.recipient)}</span>`;
    }

    let qtyBadge = "";
    if (h.maxClaims && h.maxClaims > 1) {
      const left = Math.max(0, h.maxClaims - (h.claimedCount || 0));
      qtyBadge = `<span class="tag-pill" style="color:#f59e0b; border-color: rgba(245,158,11,0.3);">${left}/${h.maxClaims} Left</span>`;
    }

    return `
      <div class="handout-card" data-id="${escapeHtml(h.id)}">
        <div class="handout-card-top">
          <span class="handout-type-badge ${badgeClass}">${typeLabel}</span>
          ${recipientBadge}
          ${qtyBadge}
          ${isShared ? `<span class="tag-pill" style="color:#34d399; border-color: rgba(16,185,129,0.3);">Shared</span>` : ''}
        </div>
        <div class="handout-card-title">${escapeHtml(h.title || "Untitled Handout")}</div>
        ${weaponStatHtml}
        <div class="handout-card-snippet">${escapeHtml(snippet || "No details provided...")}</div>
        <div class="handout-card-meta">
          <span>${authorStr} • ${dateStr}</span>
          <div class="handout-card-actions">
            ${claimActionHtml}
            <button type="button" class="btn btn-xs btn-outline open-handout-btn" data-id="${escapeHtml(h.id)}">View</button>
            ${canManage ? `<button type="button" class="btn btn-xs btn-ghost delete-handout-btn" data-id="${escapeHtml(h.id)}" title="Delete">&times;</button>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function openHandoutViewer(handoutId) {
  const activeRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
  if (!activeRoom) {
    showStatus("Connect to a party room to view party handouts.");
    return;
  }
  const combined = [...partyRoomHandouts];
  const h = combined.find((item) => item.id === handoutId);
  if (!h || !canISeeHandout(h)) return;

  const modal = document.getElementById("handoutModal");
  const viewMode = document.getElementById("handoutViewMode");
  const editMode = document.getElementById("handoutEditMode");
  if (!modal || !viewMode || !editMode) return;

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText("handoutModalTitle", h.title || "Party Handout");
  setText("parchmentTitle", h.title || "Ancient Parchment");

  let typeBadgeText = (h.type || "letter").toUpperCase();
  if (h.recipient && h.recipient !== "all") {
    typeBadgeText += ` • FOR: ${h.recipient.toUpperCase()}`;
  }
  setText("parchmentTypeBadge", typeBadgeText);
  setText("parchmentOrigin", h.author ? `Origin: ${h.author}` : "Origin: Unknown");
  setText("parchmentDate", h.date ? `Date: ${h.date}` : "Date: 1492 DR");

  // Seal Icon
  const sealEl = document.getElementById("parchmentSealIcon");
  if (sealEl) {
    sealEl.textContent = "";
  }

  // Interactive Claim Box
  const claimBox = document.getElementById("parchmentClaimBox");
  const claimInfo = document.getElementById("parchmentClaimInfo");
  const claimBtn = document.getElementById("parchmentClaimBtn");
  const isClaimed = myClaimedHandoutIds.includes(h.id);
  const canClaim = canIClaimHandout(h);
  const fullyClaimed = isHandoutFullyClaimed(h);

  if (claimBox && claimInfo && claimBtn) {
    if (h.type === "weapon" && (h.item || h.weapon)) {
      const w = h.weapon || h.item;
      claimBox.style.display = "flex";
      const statParts = [];
      if (w.dmg) statParts.push(`Damage: ${w.dmg}`);
      if (w.type || w.atk) statParts.push(`Type: ${w.type || w.atk}`);
      const statDesc = statParts.length > 0 ? statParts.join(" • ") : "Arsenal Weapon";
      const notesDesc = w.notes ? `<div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">${escapeHtml(w.notes)}</div>` : "";

      claimInfo.innerHTML = `
        <span class="claim-info-title">${escapeHtml(w.name || h.title)}</span>
        <span class="claim-info-sub">${escapeHtml(statDesc)}</span>
        ${notesDesc}
      `;
      if (canClaim) {
        claimBtn.style.display = "inline-flex";
        claimBtn.textContent = "Claim";
        claimBtn.className = "btn btn-primary claim-weapon-btn";
        claimBtn.dataset.id = h.id;
        claimBtn.dataset.type = "weapon";
      } else if (fullyClaimed) {
        claimBtn.style.display = "none";
        claimInfo.innerHTML += `<span class="claimed-badge" style="margin-top:0.35rem; opacity:0.65;">${myCount > 0 ? 'In Weapons Arsenal' : 'Already claimed'}</span>`;
      } else if (isClaimed) {
        claimBtn.style.display = "none";
        claimInfo.innerHTML += '<span class="claimed-badge" style="margin-top:0.35rem;">In Weapons Arsenal</span>';
      } else {
        claimBtn.style.display = "none";
        claimInfo.innerHTML += '<span class="claimed-badge" style="margin-top:0.35rem; opacity:0.65;">Not claimable</span>';
      }
    } else if (h.type === "item" && h.item) {
      claimBox.style.display = "flex";
      const maxClaims = parseInt(h.maxClaims, 10) || 1;
      const claimedCount = parseInt(h.claimedCount, 10) || 0;
      const left = Math.max(0, maxClaims - claimedCount);
      const myCount = myClaimedHandoutIds.filter((id) => id === h.id).length;

      let countNote = "";
      if (maxClaims > 1) {
        countNote = ` • Available: ${left}/${maxClaims}`;
      }
      if (myCount > 0) {
        countNote += ` (You claimed: ${myCount})`;
      }

      claimInfo.innerHTML = `
        <span class="claim-info-title">${escapeHtml(h.item.name || h.title)} (x${h.item.qty || 1}${countNote})</span>
        <span class="claim-info-sub">Weight: ${h.item.weight || 0} lbs each</span>
      `;
      if (left > 0 && canClaim) {
        claimBtn.style.display = "inline-flex";
        claimBtn.className = "btn btn-primary claim-item-btn";
        claimBtn.dataset.id = h.id;
        claimBtn.dataset.type = "item";
        claimBtn.dataset.qty = "1";
        claimBtn.textContent = "Claim";
      } else if (fullyClaimed) {
        claimBtn.style.display = "none";
        claimInfo.innerHTML += `<span class="claimed-badge" style="margin-top:0.35rem; opacity:0.75;">All ${maxClaims} claimed${myCount > 0 ? ` (You have ${myCount})` : ''}</span>`;
      } else if (isClaimed) {
        claimBtn.style.display = "none";
        claimInfo.innerHTML += `<span class="claimed-badge" style="margin-top:0.35rem;">Claimed (${myCount}) in Inventory</span>`;
      } else {
        claimBtn.style.display = "none";
        claimInfo.innerHTML += '<span class="claimed-badge" style="margin-top:0.35rem; opacity:0.65;">Not claimable</span>';
      }
    } else if (h.type === "coin" && h.coins) {
      claimBox.style.display = "flex";
      let pills = "";
      if (h.coins.pp) pills += `<span class="coin-pill pp">${h.coins.pp} PP</span>`;
      if (h.coins.gp) pills += `<span class="coin-pill gp">${h.coins.gp} GP</span>`;
      if (h.coins.ep) pills += `<span class="coin-pill ep">${h.coins.ep} EP</span>`;
      if (h.coins.sp) pills += `<span class="coin-pill sp">${h.coins.sp} SP</span>`;
      if (h.coins.cp) pills += `<span class="coin-pill cp">${h.coins.cp} CP</span>`;
      claimInfo.innerHTML = `
        <span class="claim-info-title">Treasure Coins</span>
        <div class="handout-coins-pills">${pills}</div>
      `;
      if (isClaimed) {
        claimBtn.style.display = "none";
        claimInfo.innerHTML += '<span class="claimed-badge" style="margin-top:0.35rem;">Claimed in Vault</span>';
      } else if (canClaim) {
        claimBtn.style.display = "inline-flex";
        claimBtn.textContent = "Claim";
        claimBtn.className = "btn btn-primary claim-coins-btn";
        claimBtn.dataset.id = h.id;
        claimBtn.dataset.type = "coin";
      } else if (fullyClaimed) {
        claimBtn.style.display = "none";
        claimInfo.innerHTML += '<span class="claimed-badge" style="margin-top:0.35rem; opacity:0.65;">All treasure claimed</span>';
      } else {
        claimBtn.style.display = "none";
        claimInfo.innerHTML += '<span class="claimed-badge" style="margin-top:0.35rem; opacity:0.65;">Not claimable</span>';
      }
    } else {
      claimBox.style.display = "none";
    }
  }

  const imgWrap = document.getElementById("parchmentImageWrap");
  const imgEl = document.getElementById("parchmentImage");
  if (imgWrap && imgEl) {
    if (h.imageUrl && h.imageUrl.trim()) {
      imgEl.src = h.imageUrl.trim();
      imgWrap.style.display = "block";
    } else {
      imgWrap.style.display = "none";
    }
  }

  const contentEl = document.getElementById("parchmentContent");
  if (contentEl) contentEl.textContent = h.content || "";

  // Only allow DM or creator to edit/reshare
  const canManage = canIEditOrDeleteHandout(h);
  const editBtn = document.getElementById("editCurrentHandoutBtn");
  const shareBtn = document.getElementById("shareCurrentHandoutBtn");
  if (editBtn) {
    editBtn.style.display = canManage ? "inline-flex" : "none";
    editBtn.dataset.id = h.id;
  }
  if (shareBtn) {
    shareBtn.style.display = canManage ? "inline-flex" : "none";
    shareBtn.dataset.id = h.id;
  }

  viewMode.style.display = "block";
  editMode.style.display = "none";
  modal.classList.add("open");
}

/* ==========================================================================
   PARTY HANDOUTS & LOOT SYSTEM (ENHANCED PRESETS & WORKFLOWS)
   ========================================================================== */

const SIMPLE_WEAPONS = [
  // Most Common & Popular Standard Weapons
  { label: "Dagger", name: "Dagger", dmg: "1d4", type: "Piercing", notes: "Finesse, Light, Thrown (20/60)" },
  { label: "Shortsword", name: "Shortsword", dmg: "1d6", type: "Piercing", notes: "Finesse, Light" },
  { label: "Longsword", name: "Longsword", dmg: "1d8", type: "Slashing", notes: "Versatile (1d10)" },
  { label: "Greatsword", name: "Greatsword", dmg: "2d6", type: "Slashing", notes: "Heavy, Two-Handed" },
  { label: "Shortbow", name: "Shortbow", dmg: "1d6", type: "Piercing", notes: "Ammunition (80/320), Two-Handed" },
  { label: "Longbow", name: "Longbow", dmg: "1d8", type: "Piercing", notes: "Ammunition (150/600), Heavy, Two-Handed" },
  { label: "Light Crossbow", name: "Light Crossbow", dmg: "1d8", type: "Piercing", notes: "Ammunition (80/320), Loading, Two-Handed" },
  { label: "Heavy Crossbow", name: "Heavy Crossbow", dmg: "1d10", type: "Piercing", notes: "Ammunition (100/400), Heavy, Loading, Two-Handed" },
  { label: "Hand Crossbow", name: "Hand Crossbow", dmg: "1d6", type: "Piercing", notes: "Ammunition (30/120), Light, Loading" },
  { label: "Rapier", name: "Rapier", dmg: "1d8", type: "Piercing", notes: "Finesse" },
  { label: "Scimitar", name: "Scimitar", dmg: "1d6", type: "Slashing", notes: "Finesse, Light" },
  { label: "Handaxe", name: "Handaxe", dmg: "1d6", type: "Slashing", notes: "Light, Thrown (20/60)" },
  { label: "Battleaxe", name: "Battleaxe", dmg: "1d8", type: "Slashing", notes: "Versatile (1d10)" },
  { label: "Greataxe", name: "Greataxe", dmg: "1d12", type: "Slashing", notes: "Heavy, Two-Handed" },
  { label: "Spear", name: "Spear", dmg: "1d6", type: "Piercing", notes: "Thrown (20/60), Versatile (1d8)" },
  { label: "Quarterstaff", name: "Quarterstaff", dmg: "1d6", type: "Bludgeoning", notes: "Versatile (1d8)" },
  { label: "Mace", name: "Mace", dmg: "1d6", type: "Bludgeoning", notes: "" },
  { label: "Warhammer", name: "Warhammer", dmg: "1d8", type: "Bludgeoning", notes: "Versatile (1d10)" },
  { label: "Maul", name: "Maul", dmg: "2d6", type: "Bludgeoning", notes: "Heavy, Two-Handed" },
  { label: "Javelin", name: "Javelin", dmg: "1d6", type: "Piercing", notes: "Thrown (30/120)" },
  { label: "Halberd", name: "Halberd", dmg: "1d10", type: "Slashing", notes: "Heavy, Reach, Two-Handed" },
  { label: "Glaive", name: "Glaive", dmg: "1d10", type: "Slashing", notes: "Heavy, Reach, Two-Handed" },
  { label: "Pike", name: "Pike", dmg: "1d10", type: "Piercing", notes: "Heavy, Reach, Two-Handed" },
  { label: "Trident", name: "Trident", dmg: "1d6", type: "Piercing", notes: "Thrown (20/60), Versatile (1d8)" },
  { label: "Club", name: "Club", dmg: "1d4", type: "Bludgeoning", notes: "Light" },
  { label: "Greatclub", name: "Greatclub", dmg: "1d8", type: "Bludgeoning", notes: "Two-Handed" },
  { label: "Light Hammer", name: "Light Hammer", dmg: "1d4", type: "Bludgeoning", notes: "Light, Thrown (20/60)" },
  { label: "Sickle", name: "Sickle", dmg: "1d4", type: "Slashing", notes: "Light" },
  { label: "Dart", name: "Dart", dmg: "1d4", type: "Piercing", notes: "Finesse, Thrown (20/60)" },
  { label: "Sling", name: "Sling", dmg: "1d4", type: "Bludgeoning", notes: "Ammunition (30/120)" },
  { label: "Whip", name: "Whip", dmg: "1d4", type: "Slashing", notes: "Finesse, Reach" },
  { label: "Morningstar", name: "Morningstar", dmg: "1d8", type: "Piercing", notes: "" },
  { label: "Flail", name: "Flail", dmg: "1d8", type: "Bludgeoning", notes: "" },
  { label: "War Pick", name: "War Pick", dmg: "1d8", type: "Piercing", notes: "" },
  { label: "Lance", name: "Lance", dmg: "1d12", type: "Piercing", notes: "Reach, Special" },
  { label: "Blowgun", name: "Blowgun", dmg: "1", type: "Piercing", notes: "Ammunition (25/100), Loading" },
  { label: "Net", name: "Net", dmg: "—", type: "Special", notes: "Thrown (5/15), Special" },
  { label: "Unarmed Strike", name: "Unarmed Strike", dmg: "1", type: "Bludgeoning", notes: "" }
];

function renderHandoutPresets(filterQuery = "") {
  const bar = document.getElementById("handoutPresetsBar");
  if (!bar) return;
  const q = (typeof filterQuery === "string" ? filterQuery : (document.getElementById("quickWeaponFilterInput")?.value || "")).trim().toLowerCase();
  const list = q
    ? SIMPLE_WEAPONS.map((p, idx) => ({ ...p, origIdx: idx })).filter((p) => p.name.toLowerCase().includes(q) || p.type.toLowerCase().includes(q) || p.notes.toLowerCase().includes(q))
    : SIMPLE_WEAPONS.map((p, idx) => ({ ...p, origIdx: idx }));

  if (list.length === 0) {
    bar.innerHTML = `<span style="font-size:0.72rem; color:var(--text-dim); font-style:italic;">No weapons match "${escapeHtml(q)}".</span>`;
    return;
  }
  bar.innerHTML = list.map((p) => `
    <button type="button" class="handout-preset-chip" data-preset-index="${p.origIdx}">
      ${p.label}
    </button>
  `).join("");
}

function applyLootPreset(index) {
  const p = SIMPLE_WEAPONS[index];
  if (!p) return;

  const typeSelect = document.getElementById("handoutFormType");
  if (typeSelect && typeSelect.value !== "weapon") {
    typeSelect.value = "weapon";
    updateHandoutFormVisibility();
  }

  const nameEl = document.getElementById("handoutWpnName");
  const dmgEl = document.getElementById("handoutWpnDmg");
  const typeEl = document.getElementById("handoutWpnType");
  const notesEl = document.getElementById("handoutWpnNotes");
  if (nameEl) nameEl.value = p.name || "";
  if (dmgEl) dmgEl.value = p.dmg || "";
  if (typeEl) typeEl.value = p.type || "";
  if (notesEl) notesEl.value = p.notes || "";
  showStatus(`Applied: ${p.name}`);
}

function updateHandoutCoinSplit() {
  const cp = parseInt(document.getElementById("handoutCoinCP")?.value, 10) || 0;
  const sp = parseInt(document.getElementById("handoutCoinSP")?.value, 10) || 0;
  const ep = parseInt(document.getElementById("handoutCoinEP")?.value, 10) || 0;
  const gp = parseInt(document.getElementById("handoutCoinGP")?.value, 10) || 0;
  const pp = parseInt(document.getElementById("handoutCoinPP")?.value, 10) || 0;

  const totalGP = (pp * 10) + gp + (ep * 0.5) + (sp * 0.1) + (cp * 0.01);
  const partyCount = (Array.isArray(cachedRoomMembers) && cachedRoomMembers.length > 0)
    ? Math.max(1, cachedRoomMembers.filter(m => m && !m.isDM && m.name !== "Dungeon Master" && m.id !== "dm_presence").length)
    : 4;

  const splitVal = (totalGP / partyCount).toFixed(1);
  const splitEl = document.getElementById("coinSplitText");
  if (splitEl) {
    splitEl.innerHTML = `Total Value: <strong>~${Math.round(totalGP)} GP</strong> • Split: <strong>~${splitVal} GP</strong> per adventurer (${partyCount} in party)`;
  }
}

function playLootClaimSound(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    if (type === "coin") {
      [1046.5, 1318.5, 1567.98].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.06, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.2);
      });
    } else if (type === "weapon") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  } catch (e) {}
}

async function openHandoutGiftPicker() {
  const options = [];
  if (Array.isArray(myCharacterWeapons)) {
    myCharacterWeapons.forEach((w) => {
      if (w && w.name?.trim()) {
        options.push({ category: "weapon", name: w.name, dmg: w.dmg || "", type: w.type || "", notes: w.notes || "" });
      }
    });
  }
  if (Array.isArray(myStructuredInventory)) {
    myStructuredInventory.forEach((item) => {
      if (item && item.name?.trim()) {
        options.push({ category: "item", name: item.name, qty: item.qty || 1, weight: item.weight || 0, notes: item.notes || "" });
      }
    });
  }

  if (options.length === 0) {
    showStatus("Your Weapons Arsenal and Inventory are empty.");
    return;
  }

  const selectOptions = options.map((opt, i) => ({
    value: String(i),
    label: `[${opt.category === "weapon" ? "Weapon" : "Item"}] ${stripRichHtmlToPlainText(opt.name)}`
  }));
  const choiceIdxStr = await openConfirmModalAsync({
    title: "Gift Item from Sheet",
    message: "Select an item or weapon from your sheet to populate this handout:",
    confirmLabel: "Select Item",
    selectOptions
  });
  if (choiceIdxStr === null) return;
  const idx = parseInt(choiceIdxStr, 10);
  if (isNaN(idx) || !options[idx]) return;

  const chosen = options[idx];
  const typeSelect = document.getElementById("handoutFormType");
  if (typeSelect) {
    typeSelect.value = chosen.category;
    updateHandoutFormVisibility();
  }

  if (chosen.category === "weapon") {
    const nameEl = document.getElementById("handoutWpnName");
    const dmgEl = document.getElementById("handoutWpnDmg");
    const typeEl = document.getElementById("handoutWpnType");
    const notesEl = document.getElementById("handoutWpnNotes");
    if (nameEl) nameEl.value = chosen.name;
    if (dmgEl) dmgEl.value = chosen.dmg;
    if (typeEl) typeEl.value = chosen.type;
    if (notesEl) notesEl.value = chosen.notes;
  } else {
    const nameEl = document.getElementById("handoutItemName");
    const qtyEl = document.getElementById("handoutItemQty");
    const weightEl = document.getElementById("handoutItemWeight");
    const notesEl = document.getElementById("handoutFormContent");
    if (nameEl) nameEl.value = chosen.name;
    if (qtyEl) qtyEl.value = chosen.qty;
    if (weightEl) weightEl.value = chosen.weight;
    if (notesEl) notesEl.value = chosen.notes;
  }

  showStatus(`Loaded "${chosen.name}" from your sheet! Choose recipient and click Award.`);
}

function updateHandoutFormVisibility() {
  const typeSelect = document.getElementById("handoutFormType");
  const val = typeSelect?.value || "weapon";
  const wpnBox = document.getElementById("handoutWeaponFields");
  const itemBox = document.getElementById("handoutItemFields");
  const coinBox = document.getElementById("handoutCoinFields");
  const stdBox = document.getElementById("handoutStandardFields");
  const presetsWrap = document.getElementById("handoutPresetsWrap");
  const label = document.getElementById("handoutContentLabel");
  const content = document.getElementById("handoutFormContent");

  // Sync category visual nav pills
  document.querySelectorAll(".handout-cat-btn").forEach((btn) => {
    if (btn.dataset.type) {
      btn.classList.toggle("active", btn.dataset.type === val);
    }
  });

  // Render presets (all simple weapons) and display when on weapon category
  if (presetsWrap) {
    presetsWrap.style.display = (val === "weapon") ? "block" : "none";
  }
  if (val === "weapon") {
    renderHandoutPresets();
  }

  if (wpnBox) wpnBox.style.display = (val === "weapon") ? "block" : "none";
  if (itemBox) itemBox.style.display = (val === "item") ? "block" : "none";
  if (coinBox) {
    coinBox.style.display = (val === "coin") ? "block" : "none";
    if (val === "coin") updateHandoutCoinSplit();
  }
  if (stdBox) stdBox.style.display = (val === "weapon" || val === "item" || val === "coin") ? "none" : "block";

  if (label && content) {
    if (val === "weapon") {
      label.textContent = "Weapon Lore & Special Effects";
      content.placeholder = "e.g. Forged by dwarven smiths of Mithral Hall. On a critical hit, deals extra fire damage...";
    } else if (val === "item") {
      label.textContent = "Item Description & Properties";
      content.placeholder = "e.g. Requires attunement. While holding this magical item, you gain...";
    } else if (val === "coin") {
      label.textContent = "Treasure Message / Notes";
      content.placeholder = "e.g. Loot retrieved from the necromancer's chest in the crypt...";
    } else {
      label.textContent = "Description & Lore Notes";
      content.placeholder = "Write or paste the letter, clue, contract or message here...";
    }
  }
}

function openHandoutEditor(handoutId = null) {
  const activeRoom = (connectedCampaignRoom || activeDMRoomCode || "").trim().toUpperCase();
  if (!activeRoom) {
    showStatus("Connect to a party room to create or edit handouts.");
    openPartyModal();
    return;
  }
  let preselectedType = null;
  if (typeof handoutId === "string" && ["weapon", "item", "coin", "letter"].includes(handoutId)) {
    preselectedType = handoutId;
    handoutId = null;
  }

  const modal = document.getElementById("handoutModal");
  const viewMode = document.getElementById("handoutViewMode");
  const editMode = document.getElementById("handoutEditMode");
  if (!modal || !viewMode || !editMode) return;

  const combined = [...partyRoomHandouts];
  const existingHandout = handoutId ? combined.find((item) => item.id === handoutId) : null;

  if (existingHandout && !canIEditOrDeleteHandout(existingHandout)) {
    showStatus("Only the DM or creator can edit this handout.");
    return;
  }

  const hiddenId = document.getElementById("editingHandoutId");
  const titleInput = document.getElementById("handoutFormTitle");
  const typeSelect = document.getElementById("handoutFormType");
  const recipientSelect = document.getElementById("handoutFormRecipient");
  const authorInput = document.getElementById("handoutFormAuthor");
  const imageInput = document.getElementById("handoutFormImageUrl");
  const contentInput = document.getElementById("handoutFormContent");

  const wpnNameInput = document.getElementById("handoutWpnName");
  const wpnDmgInput = document.getElementById("handoutWpnDmg");
  const wpnTypeInput = document.getElementById("handoutWpnType");
  const wpnNotesInput = document.getElementById("handoutWpnNotes");

  const itemNameInput = document.getElementById("handoutItemName");
  const itemQtyInput = document.getElementById("handoutItemQty");
  const itemWeightInput = document.getElementById("handoutItemWeight");

  const coinCP = document.getElementById("handoutCoinCP");
  const coinSP = document.getElementById("handoutCoinSP");
  const coinEP = document.getElementById("handoutCoinEP");
  const coinGP = document.getElementById("handoutCoinGP");
  const coinPP = document.getElementById("handoutCoinPP");

  if (typeSelect) {
    typeSelect.onchange = updateHandoutFormVisibility;
  }

  // Populate recipient options with connected party members (excluding DM)
  if (recipientSelect) {
    let opts = '<option value="all">Everyone in Party</option>';
    let chipsHtml = `<button type="button" class="recipient-chip ${(!existingHandout || existingHandout.recipient === 'all') ? 'active' : ''}" data-recipient="all">Everyone in Party</button>`;

    if (Array.isArray(cachedRoomMembers)) {
      cachedRoomMembers.forEach((m) => {
        if (!m) return;
        const mid = String(m.id || "");
        const mname = String(m.name || "");
        const mclass = String(m.charClass || "");
        if (mid === "dm_presence" || mid.startsWith("dm_") || mname === "Dungeon Master" || mclass === "DM" || m.isDM) {
          return;
        }
        if (m.name) {
          const isSelected = existingHandout && (existingHandout.recipient === m.name || existingHandout.recipientId === m.id);
          opts += `<option value="${escapeHtml(m.name)}" data-member-id="${escapeHtml(m.id || "")}" ${isSelected ? "selected" : ""}>${escapeHtml(m.name)}</option>`;
          chipsHtml += `<button type="button" class="recipient-chip ${isSelected ? 'active' : ''}" data-recipient="${escapeHtml(m.name)}" data-member-id="${escapeHtml(m.id || '')}">${escapeHtml(m.name)}</button>`;
        }
      });
    }
    recipientSelect.innerHTML = opts;
    const chipsContainer = document.getElementById("handoutRecipientChips");
    if (chipsContainer) chipsContainer.innerHTML = chipsHtml;
  }

  if (existingHandout) {
    const h = existingHandout;
    if (hiddenId) hiddenId.value = h.id;
    if (typeSelect) typeSelect.value = h.type || "weapon";
    if (recipientSelect) recipientSelect.value = h.recipient || "all";
    if (titleInput) titleInput.value = h.title || "";
    if (authorInput) authorInput.value = h.author || "";
    if (imageInput) imageInput.value = h.imageUrl || "";
    if (contentInput) contentInput.value = h.content || "";

    if (h.type === "weapon" || h.item?.isWeapon) {
      const w = h.weapon || h.item || {};
      if (wpnNameInput) wpnNameInput.value = w.name || h.title || "";
      if (wpnDmgInput) wpnDmgInput.value = w.dmg || "";
      if (wpnTypeInput) wpnTypeInput.value = w.type || w.atk || "";
      if (wpnNotesInput) wpnNotesInput.value = w.notes || "";
    } else {
      if (wpnNameInput) wpnNameInput.value = "";
      if (wpnDmgInput) wpnDmgInput.value = "";
      if (wpnTypeInput) wpnTypeInput.value = "";
      if (wpnNotesInput) wpnNotesInput.value = "";
    }

    if (h.item && !h.item?.isWeapon) {
      if (itemNameInput) itemNameInput.value = h.item.name || h.title || "";
      if (itemQtyInput) itemQtyInput.value = h.item.qty || 1;
      if (itemWeightInput) itemWeightInput.value = h.item.weight || 0;
    }
    if (h.coins) {
      if (coinCP) coinCP.value = h.coins.cp || 0;
      if (coinSP) coinSP.value = h.coins.sp || 0;
      if (coinEP) coinEP.value = h.coins.ep || 0;
      if (coinGP) coinGP.value = h.coins.gp || 0;
      if (coinPP) coinPP.value = h.coins.pp || 0;
    }
    const handoutTitleEl = document.getElementById("handoutModalTitle");
    if (handoutTitleEl) handoutTitleEl.textContent = "Edit Handout";
  } else {
    if (hiddenId) hiddenId.value = "";
    if (typeSelect) typeSelect.value = preselectedType || "weapon";
    if (recipientSelect) recipientSelect.value = "all";
    if (titleInput) titleInput.value = "";
    if (authorInput) authorInput.value = "";
    if (imageInput) imageInput.value = "";
    if (contentInput) contentInput.value = "";

    if (wpnNameInput) wpnNameInput.value = "";
    if (wpnDmgInput) wpnDmgInput.value = "";
    if (wpnTypeInput) wpnTypeInput.value = "";
    if (wpnNotesInput) wpnNotesInput.value = "";

    if (itemNameInput) itemNameInput.value = "";
    if (itemQtyInput) itemQtyInput.value = 1;
    if (itemWeightInput) itemWeightInput.value = 0;

    if (coinCP) coinCP.value = 0;
    if (coinSP) coinSP.value = 0;
    if (coinEP) coinEP.value = 0;
    if (coinGP) coinGP.value = 0;
    if (coinPP) coinPP.value = 0;

    const handoutTitleEl = document.getElementById("handoutModalTitle");
    if (handoutTitleEl) handoutTitleEl.textContent = "New Handout / Reward";
  }

  const filterInput = document.getElementById("quickWeaponFilterInput");
  if (filterInput) filterInput.value = "";
  updateHandoutFormVisibility();
  viewMode.style.display = "none";
  editMode.style.display = "block";
  modal.classList.add("open");
}

function saveHandoutFromForm(isDraft = false) {
  const id = document.getElementById("editingHandoutId")?.value || ("handout_" + Date.now());
  const type = document.getElementById("handoutFormType")?.value || "weapon";
  const recipientSelect = document.getElementById("handoutFormRecipient");
  const recipient = recipientSelect?.value || "all";
  const recipientId = recipientSelect?.selectedOptions?.[0]?.dataset?.memberId || "";
  const content = document.getElementById("handoutFormContent")?.value || "";

  let title = "";
  let author = "";
  let date = "";
  let imageUrl = "";
  let itemData = null;
  let coinData = null;
  let maxClaims = 1;

  if (type === "weapon") {
    const wpnName = document.getElementById("handoutWpnName")?.value.trim() || "Mystic Weapon";
    const wpnDmg = document.getElementById("handoutWpnDmg")?.value.trim() || "";
    const wpnType = document.getElementById("handoutWpnType")?.value.trim() || "";
    const wpnNotes = document.getElementById("handoutWpnNotes")?.value.trim() || "";
    title = wpnName;
    itemData = {
      name: wpnName,
      dmg: wpnDmg,
      type: wpnType,
      notes: wpnNotes,
      qty: 1,
      isWeapon: true
    };
    maxClaims = 1;
  } else if (type === "item") {
    const itemName = document.getElementById("handoutItemName")?.value.trim() || "Mysterious Item";
    const itemQty = parseInt(document.getElementById("handoutItemQty")?.value, 10) || 1;
    const itemWeight = parseFloat(document.getElementById("handoutItemWeight")?.value) || 0;
    title = itemName;
    itemData = {
      name: itemName,
      qty: itemQty,
      weight: itemWeight,
      isWeapon: false
    };
    // Total available claims is the item quantity
    maxClaims = Math.max(1, itemQty);
  } else if (type === "coin") {
    const cp = parseInt(document.getElementById("handoutCoinCP")?.value, 10) || 0;
    const sp = parseInt(document.getElementById("handoutCoinSP")?.value, 10) || 0;
    const ep = parseInt(document.getElementById("handoutCoinEP")?.value, 10) || 0;
    const gp = parseInt(document.getElementById("handoutCoinGP")?.value, 10) || 0;
    const pp = parseInt(document.getElementById("handoutCoinPP")?.value, 10) || 0;
    coinData = { cp, sp, ep, gp, pp };
    const parts = [];
    if (pp) parts.push(`${pp} PP`);
    if (gp) parts.push(`${gp} GP`);
    if (ep) parts.push(`${ep} EP`);
    if (sp) parts.push(`${sp} SP`);
    if (cp) parts.push(`${cp} CP`);
    title = parts.length > 0 ? parts.join(", ") : "Treasure Coins";
    maxClaims = 1;
  } else {
    title = document.getElementById("handoutFormTitle")?.value.trim() || "Untitled Handout";
    author = document.getElementById("handoutFormAuthor")?.value.trim() || "";
    date = "";
    imageUrl = document.getElementById("handoutFormImageUrl")?.value.trim() || "";
    maxClaims = 1;
  }

  const isDM = Boolean(activeDMRoomCode && activeDMRoomCode === (connectedCampaignRoom || activeDMRoomCode));

  const handoutObj = {
    id,
    title,
    type,
    recipient,
    recipientId,
    claimedBy: [],
    claimedCount: 0,
    maxClaims,
    author: author || (isDM ? "Dungeon Master" : (getPlainTextFieldValue(document.getElementById("charName")) || "Adventurer")),
    authorUid: auth?.currentUser?.uid || "anon",
    date: date || new Date().toLocaleDateString(),
    imageUrl,
    content,
    item: itemData,
    coins: coinData,
    isShared: false,
    updatedAt: Date.now()
  };

  const existingIdx = myHandouts.findIndex((h) => h.id === id);
  if (existingIdx >= 0) {
    myHandouts[existingIdx] = { ...myHandouts[existingIdx], ...handoutObj };
  } else {
    myHandouts.unshift(handoutObj);
  }

  renderHandoutsGrid();
  saveSheet(false);
  closeModal("handoutModal");

  const activeRoom = connectedCampaignRoom || activeDMRoomCode;
  if (isDraft) {
    showStatus(`Saved "${title}" to your private stash!`);
  } else if (activeRoom) {
    shareHandoutToParty(id);
  } else {
    showStatus(`Handout "${title}" saved!`);
  }
}

async function claimHandoutWeapon(handoutId) {
  const combined = [...myHandouts, ...partyRoomHandouts];
  const h = combined.find((item) => item.id === handoutId);
  if (!h) return;
  const w = h.weapon || h.item;
  if (!w) return;

  if (!canIClaimHandout(h)) {
    if (isHandoutFullyClaimed(h)) {
      showStatus("This weapon has already been claimed!");
    } else {
      showStatus("This handout is not assigned to you.");
    }
    return;
  }

  playLootClaimSound("weapon");

  const weaponName = w.name || h.title || "Weapon";
  const weaponDmg = w.dmg || "";
  const weaponType = w.type || w.atk || "";
  const weaponNotes = w.notes || h.content || "";

  // 1. Add directly to Weapons Arsenal (myCharacterWeapons on Combat tab)
  if (!Array.isArray(myCharacterWeapons)) myCharacterWeapons = [];

  // Search for an empty row to fill first
  const emptyIndex = myCharacterWeapons.findIndex(
    (wpn) => !wpn.name && !wpn.dmg && !wpn.type && !wpn.atk && !wpn.notes
  );

  const newWeapon = {
    name: weaponName,
    dmg: weaponDmg,
    type: weaponType,
    notes: weaponNotes
  };

  if (emptyIndex !== -1) {
    myCharacterWeapons[emptyIndex] = newWeapon;
  } else {
    myCharacterWeapons.push(newWeapon);
  }

  // Handed out weapons only go into Arsenal, not into inventory

  // 2. Mark as claimed locally
  myClaimedHandoutIds.push(handoutId);

  // 4. Update claim counts on shared handout in Firestore
  const activeRoom = connectedCampaignRoom || activeDMRoomCode;
  const myIdentifier = activeCharId || getPlainTextFieldValue(document.getElementById("charName")) || "Adventurer";
  const nextClaimedBy = Array.isArray(h.claimedBy) ? [...h.claimedBy] : [];
  if (!nextClaimedBy.includes(myIdentifier)) nextClaimedBy.push(myIdentifier);
  const nextClaimedCount = (parseInt(h.claimedCount, 10) || 0) + 1;
  const isNowMax = nextClaimedCount >= (parseInt(h.maxClaims, 10) || 1);

  h.claimedBy = nextClaimedBy;
  h.claimedCount = nextClaimedCount;

  if (db && activeRoom) {
    try {
      await db.collection("campaigns").doc(activeRoom).collection("handouts").doc(handoutId).set({
        claimedBy: nextClaimedBy,
        claimedCount: nextClaimedCount,
        updatedAt: Date.now()
      }, { merge: true });

      // If max amount is claimed, remove chat announcement
      if (isNowMax) {
        const chatSnaps = await db.collection("campaigns").doc(activeRoom).collection("chat")
          .where("type", "==", "handout")
          .get();
        chatSnaps.forEach((doc) => {
          const d = doc.data();
          if (d.payload && d.payload.id === handoutId) {
            doc.ref.delete().catch((e) => console.warn("Could not delete claimed weapon chat message:", e));
          }
        });
      }
    } catch (e) {
      console.warn("Could not sync weapon claim to Firestore:", e);
    }
  }

  renderWeapons();
  renderStructuredInventory();
  updateWealthAndEncumbrance();
  renderHandoutsGrid();
  renderPartyChatMessages();
  saveSheet(true);

  if (document.getElementById("handoutModal")?.classList.contains("open")) {
    openHandoutViewer(handoutId);
  }

  showStatus(`"${weaponName}" claimed! Added directly to your Weapons Arsenal.`);
}

async function claimHandoutItem(handoutId, qtyToClaim = 1) {
  const combined = [...myHandouts, ...partyRoomHandouts];
  const h = combined.find((item) => item.id === handoutId);
  if (!h || !h.item) return;

  if (!canIClaimHandout(h)) {
    if (isHandoutFullyClaimed(h)) {
      showStatus("This loot item has already been fully claimed!");
    } else {
      showStatus("This handout is not assigned to you.");
    }
    return;
  }

  playLootClaimSound("item");

  if (!Array.isArray(myStructuredInventory)) myStructuredInventory = [];

  const maxClaims = parseInt(h.maxClaims, 10) || 1;
  const currentClaimed = parseInt(h.claimedCount, 10) || 0;
  const remaining = Math.max(1, maxClaims - currentClaimed);
  const countClaimed = Math.min(Math.max(1, parseInt(qtyToClaim, 10) || 1), remaining);

  const itemName = h.item.name || h.title || "Loot Item";
  const itemWeight = parseFloat(h.item.weight) || 0;

  // Stacking: If an item with the same name already exists in inventory, increment quantity!
  const existingItem = myStructuredInventory.find(
    (it) => it.name && it.name.trim().toLowerCase() === itemName.trim().toLowerCase()
  );

  if (existingItem) {
    existingItem.qty = (parseInt(existingItem.qty, 10) || 0) + countClaimed;
  } else {
    myStructuredInventory.push({
      equipped: false,
      name: itemName,
      qty: countClaimed,
      weight: itemWeight,
      notes: h.content || ""
    });
  }

  // Record claim
  for (let i = 0; i < countClaimed; i++) {
    myClaimedHandoutIds.push(handoutId);
  }

  // Update claim counts on shared handout
  const activeRoom = connectedCampaignRoom || activeDMRoomCode;
  const myIdentifier = activeCharId || getPlainTextFieldValue(document.getElementById("charName")) || "Adventurer";
  const nextClaimedBy = Array.isArray(h.claimedBy) ? [...h.claimedBy] : [];
  if (!nextClaimedBy.includes(myIdentifier)) nextClaimedBy.push(myIdentifier);
  const nextClaimedCount = currentClaimed + countClaimed;
  const isNowMax = nextClaimedCount >= maxClaims;

  h.claimedBy = nextClaimedBy;
  h.claimedCount = nextClaimedCount;

  if (db && activeRoom) {
    try {
      await db.collection("campaigns").doc(activeRoom).collection("handouts").doc(handoutId).set({
        claimedBy: nextClaimedBy,
        claimedCount: nextClaimedCount,
        updatedAt: Date.now()
      }, { merge: true });

      // If max amount is claimed, delete chat message so it disappears from party chat
      if (isNowMax) {
        const chatSnaps = await db.collection("campaigns").doc(activeRoom).collection("chat")
          .where("type", "==", "handout")
          .get();
        chatSnaps.forEach((doc) => {
          const d = doc.data();
          if (d.payload && d.payload.id === handoutId) {
            doc.ref.delete().catch((e) => console.warn("Could not delete claimed handout chat message:", e));
          }
        });
      }
    } catch (e) {
      console.warn("Could not sync handout claim to Firestore:", e);
    }
  }

  renderStructuredInventory();
  updateWealthAndEncumbrance();
  renderHandoutsGrid();
  renderPartyChatMessages();
  saveSheet(false);

  if (document.getElementById("handoutModal")?.classList.contains("open")) {
    openHandoutViewer(handoutId);
  }

  const claimQtyMsg = countClaimed > 1 ? ` (x${countClaimed})` : "";
  showStatus(`Added "${itemName}"${claimQtyMsg} to your inventory!`);
}

async function claimHandoutCoins(handoutId) {
  const combined = [...myHandouts, ...partyRoomHandouts];
  const h = combined.find((item) => item.id === handoutId);
  if (!h || !h.coins) return;

  if (!canIClaimHandout(h)) {
    if (isHandoutFullyClaimed(h)) {
      showStatus("These coins have already been claimed!");
    } else if (myClaimedHandoutIds.includes(handoutId)) {
      showStatus("You have already claimed these coins!");
    } else {
      showStatus("This handout is not assigned to you.");
    }
    return;
  }

  playLootClaimSound("coin");

  const cpInput = document.getElementById("coin_cp");
  const spInput = document.getElementById("coin_sp");
  const epInput = document.getElementById("coin_ep");
  const gpInput = document.getElementById("coin_gp");
  const ppInput = document.getElementById("coin_pp");

  if (cpInput && h.coins.cp) cpInput.value = (parseInt(cpInput.value, 10) || 0) + (parseInt(h.coins.cp, 10) || 0);
  if (spInput && h.coins.sp) spInput.value = (parseInt(spInput.value, 10) || 0) + (parseInt(h.coins.sp, 10) || 0);
  if (epInput && h.coins.ep) epInput.value = (parseInt(epInput.value, 10) || 0) + (parseInt(h.coins.ep, 10) || 0);
  if (gpInput && h.coins.gp) gpInput.value = (parseInt(gpInput.value, 10) || 0) + (parseInt(h.coins.gp, 10) || 0);
  if (ppInput && h.coins.pp) ppInput.value = (parseInt(ppInput.value, 10) || 0) + (parseInt(h.coins.pp, 10) || 0);

  myClaimedHandoutIds.push(handoutId);

  const activeRoom = connectedCampaignRoom || activeDMRoomCode;
  const myIdentifier = activeCharId || getPlainTextFieldValue(document.getElementById("charName")) || "Adventurer";
  const nextClaimedBy = Array.isArray(h.claimedBy) ? [...h.claimedBy] : [];
  if (!nextClaimedBy.includes(myIdentifier)) nextClaimedBy.push(myIdentifier);
  const nextClaimedCount = (parseInt(h.claimedCount, 10) || 0) + 1;
  const isNowMax = nextClaimedCount >= (parseInt(h.maxClaims, 10) || 1);

  h.claimedBy = nextClaimedBy;
  h.claimedCount = nextClaimedCount;

  if (db && activeRoom) {
    try {
      await db.collection("campaigns").doc(activeRoom).collection("handouts").doc(handoutId).set({
        claimedBy: nextClaimedBy,
        claimedCount: nextClaimedCount,
        updatedAt: Date.now()
      }, { merge: true });

      if (isNowMax) {
        const chatSnaps = await db.collection("campaigns").doc(activeRoom).collection("chat")
          .where("type", "==", "handout")
          .get();
        chatSnaps.forEach((doc) => {
          const d = doc.data();
          if (d.payload && d.payload.id === handoutId) {
            doc.ref.delete().catch((e) => console.warn("Could not delete claimed handout chat message:", e));
          }
        });
      }
    } catch (e) {
      console.warn("Could not sync coin claim to Firestore:", e);
    }
  }

  updateWealthAndEncumbrance();
  renderHandoutsGrid();
  renderPartyChatMessages();
  saveSheet(false);

  if (document.getElementById("handoutModal")?.classList.contains("open")) {
    openHandoutViewer(handoutId);
  }

  showStatus("Claimed treasure coins! Added to your Vault.");
}

async function deleteHandout(handoutId) {
  const combined = [...myHandouts, ...partyRoomHandouts];
  const h = combined.find((item) => item.id === handoutId);
  if (h && !canIEditOrDeleteHandout(h)) {
    showStatus("Only the DM or creator can delete this handout.");
    return;
  }

  const ok = await openConfirmModalAsync({
    title: "Delete Handout",
    message: "Are you sure you want to delete this handout?",
    confirmLabel: "Delete"
  });
  if (!ok) return;
  myHandouts = myHandouts.filter((item) => item.id !== handoutId);
  partyRoomHandouts = partyRoomHandouts.filter((item) => item.id !== handoutId);

  const activeRoom = connectedCampaignRoom || activeDMRoomCode;
  if (db && activeRoom) {
    try {
      await db.collection("campaigns").doc(activeRoom).collection("handouts").doc(handoutId).delete();
      const chatSnaps = await db.collection("campaigns").doc(activeRoom).collection("chat")
        .where("type", "==", "handout")
        .get();
      chatSnaps.forEach((doc) => {
        if (doc.data()?.payload?.id === handoutId) {
          doc.ref.delete().catch(() => {});
        }
      });
    } catch (e) {
      console.warn("Could not delete handout from Firestore:", e);
    }
  }

  renderHandoutsGrid();
  renderPartyChatMessages();
  saveSheet(false);
  closeModal("handoutModal");
  showStatus("Handout deleted.");
}

async function shareHandoutToParty(handoutId) {
  const activeRoom = connectedCampaignRoom || activeDMRoomCode;
  if (!db || !activeRoom) {
    showStatus("Connect to a party room to share handouts!");
    return;
  }

  const combined = [...myHandouts, ...partyRoomHandouts];
  const h = combined.find((item) => item.id === handoutId);
  if (!h) return;

  try {
    h.isShared = true;
    await db.collection("campaigns").doc(activeRoom).collection("handouts").doc(h.id).set(h, { merge: true });

    let chatText = `Shared a new handout: "${h.title}"`;
    if (h.type === "weapon") {
      chatText = h.recipient && h.recipient !== "all"
        ? `Awarded weapon to ${h.recipient}: "${h.title}"`
        : `Awarded weapon: "${h.title}"`;
    } else if (h.type === "item") {
      chatText = h.recipient && h.recipient !== "all"
        ? `Handed out loot for ${h.recipient}: "${h.title}"`
        : `Handed out loot: "${h.title}"`;
    } else if (h.type === "coin") {
      chatText = h.recipient && h.recipient !== "all"
        ? `Distributed treasure to ${h.recipient}: ${h.title}`
        : `Distributed treasure: ${h.title}`;
    }

    await sendPartyChatMessage(chatText, "handout", h);
    renderHandoutsGrid();
    renderPartyChatMessages();
    showStatus(`Shared "${h.title}" with the party!`);
  } catch (err) {
    console.error("Failed to share handout:", err);
    showStatus("Could not share handout to party room.");
  }
}

function startPartyHandoutsListener(roomCode) {
  if (!db || !roomCode) return;
  if (partyHandoutsUnsubscribe) partyHandoutsUnsubscribe();

  partyHandoutsUnsubscribe = db.collection("campaigns").doc(roomCode).collection("handouts")
    .onSnapshot((snapshot) => {
      const roomList = [];
      snapshot.forEach((doc) => {
        const d = doc.data() || {};
        if (doc.id === "owlbear_vtt" || d.id === "owlbear_vtt") {
          try {
            const parsed = JSON.parse(d.content || "{}");
            if (!vttUserLeftMap && parsed.url && typeof setOwlbearRoomUrl === "function" && parsed.url !== getStoredOwlbearUrl()) {
              setOwlbearRoomUrl(parsed.url, false);
            }
          } catch (e) {}
          return;
        }
        if (doc.id === "owlbear_vtt_state" || d.id === "owlbear_vtt_state") {
          if (typeof applyRemoteOwlbearVttState === "function") {
            applyRemoteOwlbearVttState(d);
          }
          return;
        }
        roomList.push(d);
      });
      partyRoomHandouts = roomList;
      renderHandoutsGrid();
      renderPartyChatMessages();

      const seenAt = parseInt(localStorage.getItem(HANDOUTS_SEEN_KEY) || "0", 10) || 0;
      const isJournalOpen = document.getElementById("tab-journal")?.classList.contains("active");
      const unseenCount = isJournalOpen ? 0 : roomList.filter((h) => (h.createdAt || 0) > seenAt).length;
      const jBadge = document.getElementById("journalUnreadBadge");
      if (jBadge) {
        jBadge.textContent = String(unseenCount);
        jBadge.style.display = unseenCount > 0 ? "inline-flex" : "none";
      }
    }, (err) => {
      console.warn("Handouts listener error:", err);
    });
}

function stopPartyHandoutsListener() {
  if (partyHandoutsUnsubscribe) {
    partyHandoutsUnsubscribe();
    partyHandoutsUnsubscribe = null;
  }
  partyRoomHandouts = [];
  renderHandoutsGrid();
}

/* ==========================================================================
   OFFLINE PWA & NETWORK STATUS ENGINE
   ========================================================================== */

function initPWAAndNetworkStatus() {
  function updateStatus() {
    updateNetworkBadgeSyncState();
  }

  window.addEventListener("online", () => {
    updateStatus();
    flushOfflineSyncQueue();
    showStatus("Back Online — Cloud sync active");
  });

  window.addEventListener("offline", () => {
    updateStatus();
    showStatus("Offline Mode — Changes queue safely for sync");
  });

  updateStatus();

  const muteBtn = document.getElementById("diceMuteBtn");
  if (muteBtn) {
    const muted = isAudioMuted();
    muteBtn.innerHTML = getAudioToggleSvg(muted);
    muteBtn.title = muted ? "Sound effects muted (click to unmute)" : "Mute / Unmute dice & rest audio";
  }
  const shareCb = document.getElementById("autoShareRollsCb");
  if (shareCb) {
    shareCb.checked = localStorage.getItem(AUTO_SHARE_ROLLS_KEY) === "true";
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js?v=104", { updateViaCache: "none" }).then((reg) => {
        reg.update().catch(() => {});
        console.log("5e Sheet Service Worker registered:", reg.scope);
      }).catch((err) => {
        console.log("5e Sheet Service Worker failed:", err);
      });
    });
  }

  // Hook chat form submit listeners
  document.getElementById("floatingChatForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("floatingChatInput");
    if (!input || !input.value.trim()) return;
    sendPartyChatMessage(input.value.trim());
    input.value = "";
  });

  // Hook exhaustion input explainer
  const exhInput = document.getElementById("exhaustionLevel");
  if (exhInput) {
    exhInput.addEventListener("focus", () => openConditionExplainer("exhaustion"));
    exhInput.addEventListener("click", () => openConditionExplainer("exhaustion"));
    exhInput.addEventListener("input", () => {
      if (getExhaustionLevel() > 0) {
        openConditionExplainer("exhaustion");
      } else {
        closeConditionExplainer();
      }
    });
  }
}

function initFloatingPartyChatDragAndResize() {
  const panel = document.getElementById("floatingPartyChat");
  if (!panel) return;

  const header = panel.querySelector(".floating-chat-header");
  const resizeHandle = document.getElementById("chatResizeHandle");

  // Restore saved position/size if available
  try {
    const savedPos = JSON.parse(localStorage.getItem("partyChatPos") || "null");
    if (savedPos && typeof savedPos.left === "number" && typeof savedPos.top === "number") {
      const maxLeft = Math.max(0, window.innerWidth - (savedPos.width || 380));
      const maxTop = Math.max(0, window.innerHeight - 50);
      const left = Math.max(0, Math.min(savedPos.left, maxLeft));
      const top = Math.max(0, Math.min(savedPos.top, maxTop));
      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
      panel.style.bottom = "auto";
      panel.style.right = "auto";
      panel.style.margin = "0";
    }
    const savedSize = JSON.parse(localStorage.getItem("partyChatSize") || "null");
    if (savedSize && typeof savedSize.width === "number" && typeof savedSize.height === "number") {
      const width = Math.max(300, Math.min(savedSize.width, window.innerWidth - 10));
      const height = Math.max(320, Math.min(savedSize.height, window.innerHeight - 20));
      panel.style.width = `${width}px`;
      panel.style.height = `${height}px`;
    }
  } catch (err) {
    console.warn("Could not load party chat pos/size:", err);
  }

  // --- DRAGGING VIA HEADER ---
  if (header) {
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;
    let panelWidth = 0;
    let panelHeight = 0;

    function startDrag(e) {
      if (e.target.closest("button, input, select, textarea, a, .chat-room-badge")) return;
      isDragging = true;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      startX = clientX;
      startY = clientY;

      const rect = panel.getBoundingClientRect();
      initialLeft = rect.left;
      initialTop = rect.top;
      panelWidth = rect.width;
      panelHeight = rect.height;

      panel.style.left = `${initialLeft}px`;
      panel.style.top = `${initialTop}px`;
      panel.style.bottom = "auto";
      panel.style.right = "auto";
      panel.style.margin = "0";

      document.body.classList.add("chat-dragging");

      if (e.type === "mousedown") {
        window.addEventListener("mousemove", onDragMove);
        window.addEventListener("mouseup", onDragEnd);
      } else if (e.type === "touchstart") {
        window.addEventListener("touchmove", onDragMove, { passive: false });
        window.addEventListener("touchend", onDragEnd);
      }
    }

    function onDragMove(e) {
      if (!isDragging) return;
      if (e.cancelable && e.type === "touchmove") e.preventDefault();

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const dx = clientX - startX;
      const dy = clientY - startY;

      let newLeft = initialLeft + dx;
      let newTop = initialTop + dy;

      const maxLeft = Math.max(0, window.innerWidth - panelWidth);
      const maxTop = Math.max(0, window.innerHeight - 50);

      newLeft = Math.max(0, Math.min(newLeft, maxLeft));
      newTop = Math.max(0, Math.min(newTop, maxTop));

      panel.style.left = `${newLeft}px`;
      panel.style.top = `${newTop}px`;
    }

    function onDragEnd() {
      if (!isDragging) return;
      isDragging = false;
      document.body.classList.remove("chat-dragging");

      window.removeEventListener("mousemove", onDragMove);
      window.removeEventListener("mouseup", onDragEnd);
      window.removeEventListener("touchmove", onDragMove);
      window.removeEventListener("touchend", onDragEnd);

      const rect = panel.getBoundingClientRect();
      try {
        localStorage.setItem("partyChatPos", JSON.stringify({ left: rect.left, top: rect.top, width: rect.width }));
      } catch (err) {}
    }

    header.addEventListener("mousedown", startDrag);
    header.addEventListener("touchstart", startDrag, { passive: true });

    // Double-click header to toggle expand/restore
    header.addEventListener("dblclick", (e) => {
      if (e.target.closest("button, input, select, textarea, a")) return;
      toggleFloatingChatExpanded();
    });
  }

  // --- RESIZING VIA CORNER HANDLE ---
  if (resizeHandle) {
    let isResizing = false;
    let startX = 0;
    let startY = 0;
    let startWidth = 0;
    let startHeight = 0;

    function startResize(e) {
      isResizing = true;
      e.preventDefault();
      e.stopPropagation();

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      startX = clientX;
      startY = clientY;

      const rect = panel.getBoundingClientRect();
      startWidth = rect.width;
      startHeight = rect.height;

      document.body.classList.add("chat-resizing");

      if (e.type === "mousedown") {
        window.addEventListener("mousemove", onResizeMove);
        window.addEventListener("mouseup", onResizeEnd);
      } else if (e.type === "touchstart") {
        window.addEventListener("touchmove", onResizeMove, { passive: false });
        window.addEventListener("touchend", onResizeEnd);
      }
    }

    function onResizeMove(e) {
      if (!isResizing) return;
      if (e.cancelable) e.preventDefault();

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const dx = clientX - startX;
      const dy = clientY - startY;

      const rect = panel.getBoundingClientRect();
      const maxW = window.innerWidth - rect.left - 10;
      const maxH = window.innerHeight - rect.top - 10;

      const newW = Math.max(300, Math.min(startWidth + dx, maxW));
      const newH = Math.max(320, Math.min(startHeight + dy, maxH));

      panel.style.width = `${newW}px`;
      panel.style.height = `${newH}px`;
    }

    function onResizeEnd() {
      if (!isResizing) return;
      isResizing = false;
      document.body.classList.remove("chat-resizing");

      window.removeEventListener("mousemove", onResizeMove);
      window.removeEventListener("mouseup", onResizeEnd);
      window.removeEventListener("touchmove", onResizeMove);
      window.removeEventListener("touchend", onResizeEnd);

      const rect = panel.getBoundingClientRect();
      try {
        localStorage.setItem("partyChatSize", JSON.stringify({ width: rect.width, height: rect.height }));
      } catch (err) {}
    }

    resizeHandle.addEventListener("mousedown", startResize);
    resizeHandle.addEventListener("touchstart", startResize, { passive: false });
  }

  // Window resize bounds check
  window.addEventListener("resize", () => {
    clampFloatingChatToBounds();
  });
}

/* ==========================================================================
   MASTER ADMIN PANEL CONTROLLER (RESTRICTED TO OWNER EMAIL)
   ========================================================================== */

let currentSessionId = sessionStorage.getItem("codex_session_id");
if (!currentSessionId) {
  currentSessionId = "sess_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8);
  try {
    sessionStorage.setItem("codex_session_id", currentSessionId);
  } catch (e) {}
}

let presenceHeartbeatInterval = null;
let lastHeartbeatSentAt = 0;
let adminPresenceUnsubscribe = null;
let adminActivePresenceSessions = [];
let activePresenceFilter = "all";

function getDeviceDescription() {
  const ua = navigator.userAgent || "";
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const os = /Macintosh|Mac OS X/i.test(ua) ? "Mac" :
    (/Windows/i.test(ua) ? "Windows" :
    (/Linux/i.test(ua) ? "Linux" :
    (/iPhone|iPad|iPod/i.test(ua) ? "iOS" :
    (/Android/i.test(ua) ? "Android" : "Device"))));
  return `${isMobile ? "Mobile" : "Desktop"} (${os})`;
}

async function sendSessionHeartbeat(force = false) {
  if (!db) return;
  const now = Date.now();
  if (!force && now - lastHeartbeatSentAt < 12000) return;
  lastHeartbeatSentAt = now;

  try {
    const user = auth?.currentUser || currentUser;
    const email = (user && !user.isAnonymous && user.email) ? user.email.trim() : "";
    const charName = getPlainTextFieldValue(document.getElementById("charName"));
    const activeRoom = connectedCampaignRoom || activeDMRoomCode || "";
    const role = activeDMRoomCode ? "Dungeon Master" : (connectedCampaignRoom ? "Player" : "Stand-alone");

    const memberPayload = {
      id: currentSessionId,
      name: (charName || (email ? email.split("@")[0] : "Adventurer")).substring(0, 100),
      charClass: (email || "Guest Visitor").substring(0, 100),
      charRace: getDeviceDescription().substring(0, 100),
      charBackground: (activeRoom ? `Party: ${activeRoom}` : "Solo Sheet").substring(0, 100),
      charAlignment: (role || "Stand-alone").substring(0, 100),
      ownerUid: (user?.uid || "anon").substring(0, 128),
      updatedAt: now
    };

    await db.collection("campaigns").doc("CODEX_PRESENCE").collection("members").doc(currentSessionId).set(memberPayload, { merge: true });
  } catch (err) {
    // Non-blocking background heartbeat
  }
}

let sessionPresenceInitialized = false;

function initSessionPresence() {
  sendSessionHeartbeat(true);

  if (!presenceHeartbeatInterval) {
    presenceHeartbeatInterval = setInterval(() => {
      sendSessionHeartbeat();
    }, 28000);
  }

  if (sessionPresenceInitialized) return;
  sessionPresenceInitialized = true;

  // Trigger heartbeat when user returns to tab
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      sendSessionHeartbeat(true);
    }
  });

  // Trigger throttled heartbeat on user interactions
  const throttledActivity = () => {
    const now = Date.now();
    if (now - lastHeartbeatSentAt > 15000) {
      sendSessionHeartbeat();
    }
  };
  window.addEventListener("click", throttledActivity, { passive: true });
  window.addEventListener("keydown", throttledActivity, { passive: true });

  // On page unload, attempt to remove session
  window.addEventListener("beforeunload", () => {
    if (db && currentSessionId) {
      try {
        db.collection("campaigns").doc("CODEX_PRESENCE").collection("members").doc(currentSessionId).delete().catch(() => {});
      } catch (e) {}
    }
  });
}

function startAdminPresenceListener() {
  if (!db || !isAdminSession()) return;
  stopAdminPresenceListener();

  const container = document.getElementById("adminActiveUsersList");
  if (container && (!adminActivePresenceSessions || adminActivePresenceSessions.length === 0)) {
    container.innerHTML = `<div class="admin-empty-notice">Synchronizing live site users...</div>`;
  }

  adminPresenceUnsubscribe = db.collection("campaigns").doc("CODEX_PRESENCE").collection("members")
    .onSnapshot((snapshot) => {
      const now = Date.now();
      const activeCutoff = now - (3.5 * 60 * 1000); // 3.5 minutes
      const staleCutoff = now - (25 * 60 * 1000);  // 25 minutes
      const sessions = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        if (!data) return;
        const lastSeen = data.updatedAt || 0;
        if (lastSeen >= activeCutoff) {
          const email = (data.charClass && data.charClass.includes("@")) ? data.charClass : "";
          sessions.push({
            id: doc.id,
            sessionId: doc.id,
            email: email,
            displayName: data.name || (email ? email.split("@")[0] : "Adventurer"),
            activeCharName: data.name || "",
            device: data.charRace || "Device",
            activeRoom: (data.charBackground || "").replace(/^Party:\s*/, ""),
            role: data.charAlignment || "Player",
            uid: data.ownerUid || "anon",
            lastSeen: lastSeen
          });
        } else if (lastSeen < staleCutoff) {
          doc.ref.delete().catch(() => {});
        }
      });

      // Sort: Logged-in users with email first, then newest lastSeen
      sessions.sort((a, b) => {
        const aHas = Boolean(a.email);
        const bHas = Boolean(b.email);
        if (aHas !== bHas) return bHas ? 1 : -1;
        return (b.lastSeen || 0) - (a.lastSeen || 0);
      });

      adminActivePresenceSessions = sessions;
      renderAdminPresenceUI();
    }, (err) => {
      console.warn("Admin presence listener error:", err);
      const listEl = document.getElementById("adminActiveUsersList");
      if (listEl) {
        listEl.innerHTML = `<div class="admin-empty-notice" style="color: #f87171;">Could not connect to live presence stream: ${escapeHtml(err.message)}</div>`;
      }
    });
}

function stopAdminPresenceListener() {
  if (adminPresenceUnsubscribe) {
    adminPresenceUnsubscribe();
    adminPresenceUnsubscribe = null;
  }
}

function renderAdminPresenceUI() {
  const onlineStatEl = document.getElementById("adminStatOnlineUsers");
  const onlineSubEl = document.getElementById("adminStatOnlineSub");
  const countAllEl = document.getElementById("adminCountAllUsers");
  const countEmailEl = document.getElementById("adminCountEmailUsers");
  const countGuestEl = document.getElementById("adminCountGuestUsers");
  const listContainer = document.getElementById("adminActiveUsersList");

  const sessions = adminActivePresenceSessions || [];
  const loggedUsers = sessions.filter((s) => Boolean(s.email));
  const guestUsers = sessions.filter((s) => !s.email);

  const totalCount = sessions.length;
  const loggedCount = loggedUsers.length;
  const guestCount = guestUsers.length;

  if (onlineStatEl) onlineStatEl.textContent = totalCount;
  if (onlineSubEl) {
    onlineSubEl.textContent = `${loggedCount} logged-in (${loggedCount === 1 ? '1 email' : loggedCount + ' emails'}) &bull; ${guestCount} guest(s)`;
  }
  if (countAllEl) countAllEl.textContent = totalCount;
  if (countEmailEl) countEmailEl.textContent = loggedCount;
  if (countGuestEl) countGuestEl.textContent = guestCount;

  if (!listContainer) return;

  let filtered = sessions;
  if (activePresenceFilter === "logged") {
    filtered = loggedUsers;
  } else if (activePresenceFilter === "guest") {
    filtered = guestUsers;
  }

  if (filtered.length === 0) {
    if (activePresenceFilter === "logged") {
      listContainer.innerHTML = `<div class="admin-empty-notice">No users with registered emails are currently active.</div>`;
    } else if (activePresenceFilter === "guest") {
      listContainer.innerHTML = `<div class="admin-empty-notice">No guest/anonymous visitors active.</div>`;
    } else {
      listContainer.innerHTML = `<div class="admin-empty-notice">No active visitors detected. Waiting for connections...</div>`;
    }
    return;
  }

  const now = Date.now();
  listContainer.innerHTML = filtered.map((s) => {
    const isMe = (s.sessionId === currentSessionId || (auth?.currentUser && s.uid === auth.currentUser.uid));
    const isOwner = Boolean(s.email && s.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase());
    const isSecondaryAdmin = Boolean(s.email && additionalAdminEmails.map(e => e.toLowerCase()).includes(s.email.toLowerCase()));

    const ageSec = Math.max(0, Math.round((now - (s.lastSeen || now)) / 1000));
    const isIdle = ageSec > 50;
    const statusText = isIdle ? `Idle (${Math.round(ageSec / 60)}m ago)` : "Active Now";
    const statusClass = isIdle ? "idle-now" : "active-now";

    const roomText = s.activeRoom ? `Room: ${s.activeRoom} (${s.role || 'Member'})` : `Solo Session`;
    const charText = s.activeCharName || s.displayName || "Adventurer";
    const deviceText = s.device || "Browser";

    return `
      <div class="admin-user-card ${isMe ? 'is-self' : ''} ${s.email ? 'is-logged' : ''}">
        <div class="admin-user-main">
          <div class="admin-user-email-row">
            ${s.email
              ? `<span class="admin-user-email">${escapeHtml(s.email)}</span>`
              : `<span class="admin-user-guest">Guest Visitor</span>`
            }
            ${isOwner ? '<span class="admin-badge-pill" style="color: #fbbf24;">Owner</span>' : ''}
            ${(!isOwner && isSecondaryAdmin) ? '<span class="admin-badge-pill" style="color: #60a5fa;">Admin</span>' : ''}
            ${(!isOwner && !isSecondaryAdmin && s.email) ? '<span class="admin-badge-pill" style="color: #93c5fd;">Player</span>' : ''}
            ${isMe ? '<span class="admin-badge-pill" style="color: #34d399;">(You)</span>' : ''}
          </div>
          <div class="admin-user-details">
            <span class="admin-user-char">${escapeHtml(charText)}</span>
            <span class="admin-user-sep">&bull;</span>
            <span class="admin-user-room">${escapeHtml(roomText)}</span>
          </div>
        </div>
        <div class="admin-user-meta">
          <span class="admin-user-device">${escapeHtml(deviceText)}</span>
          <span class="admin-user-status ${statusClass}">${escapeHtml(statusText)}</span>
        </div>
      </div>
    `;
  }).join("");
}

function openAdminModal() {
  if (!isAdminSession()) {
    showStatus("Access restricted to master administrator.", 3000);
    return;
  }
  const modal = document.getElementById("adminModal");
  if (modal) {
    modal.style.display = "flex";
    modal.classList.add("open");
  }
  loadAdminOverview();
  startAdminPresenceListener();
}

function closeAdminModal() {
  const modal = document.getElementById("adminModal");
  if (modal) {
    modal.classList.remove("open");
    modal.style.display = "none";
  }
  stopAdminPresenceListener();
}

function switchAdminTab(tabId) {
  const tabs = document.querySelectorAll(".admin-tab-btn");
  tabs.forEach((tab) => {
    if (tab.dataset.tab === tabId) {
      tab.classList.add("active");
    } else {
      tab.classList.remove("active");
    }
  });

  const panes = document.querySelectorAll(".admin-tab-pane");
  panes.forEach((pane) => {
    if (pane.id === tabId) {
      pane.classList.add("active");
    } else {
      pane.classList.remove("active");
    }
  });

  if (tabId === "adminTabCampaigns") {
    stopAdminPresenceListener();
    loadAdminCampaigns();
  } else if (tabId === "adminTabOverview") {
    loadAdminOverview();
    startAdminPresenceListener();
  } else {
    stopAdminPresenceListener();
    if (tabId === "adminTabDiagnostics") {
      renderAdminEmailsList();
    }
  }
}

function loadAdminOverview() {
  const emailEl = document.getElementById("adminUserEmailText");
  const uidEl = document.getElementById("adminUserUidText");
  const rosterCountEl = document.getElementById("adminStatRosterCount");
  const roomEl = document.getElementById("adminStatPartyRoom");
  const roleEl = document.getElementById("adminStatPartyRole");
  const storageEl = document.getElementById("adminStatStorageSize");

  const curUser = auth?.currentUser;
  if (emailEl) emailEl.textContent = (curUser && curUser.email) || PRIMARY_ADMIN_EMAIL;
  if (uidEl) uidEl.textContent = `UID: ${(curUser && curUser.uid) || "Local/Dev"}`;

  try {
    const roster = JSON.parse(localStorage.getItem(ROSTER_STORAGE_KEY) || "{}");
    if (rosterCountEl) rosterCountEl.textContent = Object.keys(roster).length;
  } catch (e) {
    if (rosterCountEl) rosterCountEl.textContent = "1";
  }

  const activeRoom = connectedCampaignRoom || activeDMRoomCode;
  if (roomEl) roomEl.textContent = activeRoom || "None";
  if (roleEl) {
    roleEl.textContent = activeDMRoomCode ? "Hosting as DM" : (connectedCampaignRoom ? "Connected as Player" : "Stand-alone Mode");
  }

  try {
    let totalBytes = 0;
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        totalBytes += ((localStorage[key].length + key.length) * 2);
      }
    }
    const kb = (totalBytes / 1024).toFixed(1);
    if (storageEl) storageEl.textContent = `${kb} KB`;
  } catch (e) {
    if (storageEl) storageEl.textContent = "Unknown";
  }

  // Pre-fill target room inputs if active
  const broadcastInput = document.getElementById("adminCustomRoomCode");
  if (broadcastInput && activeRoom && !broadcastInput.value) {
    broadcastInput.value = activeRoom;
  }
  const dispenserRoom = document.getElementById("adminDispenserRoom");
  if (dispenserRoom && activeRoom && !dispenserRoom.value) {
    dispenserRoom.value = activeRoom;
  }

  sendSessionHeartbeat(true);
}

async function loadAdminCampaigns() {
  const container = document.getElementById("adminRoomsList");
  if (!container) return;

  container.innerHTML = `<div class="admin-empty-notice">Querying Firestore campaign records...</div>`;

  // Fetch cloud purged registry if available
  if (db) {
    try {
      const purgedSnap = await db.collection("campaigns").doc("CODEX_GLOBAL_SYSTEM").collection("handouts").doc("purged_campaigns").get().catch(() => null);
      if (purgedSnap && purgedSnap.exists) {
        const cloudPurged = JSON.parse(purgedSnap.data()?.content || "[]");
        if (Array.isArray(cloudPurged)) {
          cloudPurged.forEach((r) => addPurgedRoom(r));
        }
      }
    } catch (e) {}
  }

  const purgedRooms = getPurgedRooms();
  const discoveredRooms = new Map();

  // 1. Gather all local created and recent rooms (skipping purged)
  getCreatedRooms().forEach((code) => {
    const clean = (code || "").trim().toUpperCase();
    if (clean && !purgedRooms.has(clean)) {
      discoveredRooms.set(clean, { code: clean, isCreatedByMe: true, source: "Local Creator Registry" });
    }
  });
  getRecentRooms().forEach((code) => {
    const clean = (code || "").trim().toUpperCase();
    if (clean && !purgedRooms.has(clean) && !discoveredRooms.has(clean)) {
      discoveredRooms.set(clean, { code: clean, source: "Recent History" });
    }
  });
  if (connectedCampaignRoom) {
    const clean = connectedCampaignRoom.trim().toUpperCase();
    if (clean && !purgedRooms.has(clean) && !discoveredRooms.has(clean)) {
      discoveredRooms.set(clean, { code: clean, source: "Active Session" });
    }
  }
  if (activeDMRoomCode) {
    const clean = activeDMRoomCode.trim().toUpperCase();
    if (clean && !purgedRooms.has(clean) && !discoveredRooms.has(clean)) {
      discoveredRooms.set(clean, { code: clean, isCreatedByMe: true, source: "Active DM Session" });
    }
  }

  // 2. Query Firestore collection
  if (db) {
    try {
      const snap = await db.collection("campaigns").limit(50).get();
      snap.forEach((doc) => {
        const rawCode = doc.id;
        if (!rawCode || rawCode.startsWith("__") || rawCode === "CODEX_PRESENCE" || rawCode === "CODEX_GLOBAL_SYSTEM" || rawCode === "GLOBAL_PRESENCE" || rawCode === "GLOBAL_SYSTEM") return;
        const code = rawCode.trim().toUpperCase();
        if (purgedRooms.has(code)) return;
        const data = doc.data() || {};
        discoveredRooms.set(code, {
          code,
          creatorUid: data.creatorUid || "unknown",
          creatorEmail: data.creatorEmail || "",
          createdAt: data.createdAt,
          isCreatedByMe: data.creatorUid === auth?.currentUser?.uid,
          source: "Live Firestore"
        });
      });
    } catch (err) {
      console.warn("Admin could not list all campaigns directly from Firestore:", err);
    }
  }

  if (discoveredRooms.size === 0) {
    container.innerHTML = `
      <div class="admin-empty-notice">
        No active or historic campaign rooms found. When rooms are created or joined, they will appear here.
      </div>
    `;
    return;
  }

  const roomItems = Array.from(discoveredRooms.values());
  container.innerHTML = roomItems.map((room) => {
    const isCurrent = (connectedCampaignRoom === room.code || activeDMRoomCode === room.code);
    const dateStr = room.createdAt ? new Date(room.createdAt).toLocaleDateString() : (room.source || "Active");

    let ownerDisplay = "Guest";
    if (room.creatorEmail) {
      ownerDisplay = room.creatorEmail;
    } else if (room.isCreatedByMe && auth?.currentUser?.email && !auth.currentUser.isAnonymous) {
      ownerDisplay = auth.currentUser.email;
    } else if (Array.isArray(adminActivePresenceSessions) && adminActivePresenceSessions.length > 0) {
      const match = adminActivePresenceSessions.find((s) =>
        (s.uid && room.creatorUid && room.creatorUid !== "local" && s.uid === room.creatorUid && s.email) ||
        (s.activeRoom === room.code && s.role === "Dungeon Master" && s.email)
      );
      if (match && match.email) ownerDisplay = match.email;
    }
    const isGuest = (ownerDisplay === "Guest");

    return `
      <div class="admin-room-item">
        <div class="admin-room-info">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span class="admin-room-code">${escapeHtml(room.code)}</span>
            ${isCurrent ? '<span class="admin-badge-pill" style="color: #4ade80;">Active</span>' : ''}
            ${room.isCreatedByMe ? '<span class="admin-badge-pill" style="color: var(--accent-gold);">Host</span>' : ''}
          </div>
          <span class="admin-room-meta">Source: ${escapeHtml(room.source || "Firestore")} &bull; Logged: ${escapeHtml(dateStr)} &bull; Owner: <span style="color: ${isGuest ? 'var(--text-muted)' : '#60a5fa'}; font-weight: ${isGuest ? 'normal' : '600'};">${escapeHtml(ownerDisplay)}</span></span>
        </div>
        <div class="admin-room-btns">
          <button type="button" class="btn btn-gold-subtle btn-xs admin-open-chat-room-btn" data-room="${escapeHtml(room.code)}" title="Open live party chat for this campaign">Open Chat</button>
          <button type="button" class="btn btn-outline btn-xs admin-inspect-room-btn" data-room="${escapeHtml(room.code)}">Inspect</button>
          <button type="button" class="btn red btn-xs admin-delete-room-btn" data-room="${escapeHtml(room.code)}">Purge</button>
        </div>
      </div>
    `;
  }).join("");
}

async function resolveRoomOwnerEmail(roomCode, roomData) {
  // 1. Direct field on roomDoc
  if (roomData && roomData.creatorEmail && typeof roomData.creatorEmail === "string" && roomData.creatorEmail.trim()) {
    return roomData.creatorEmail.trim();
  }

  const creatorUid = roomData?.creatorUid || "";

  // 2. Local check: if current user created this room locally
  if (isLocalRoomCreator(roomCode) || activeDMRoomCode === roomCode) {
    if (auth?.currentUser && !auth.currentUser.isAnonymous && auth.currentUser.email) {
      return auth.currentUser.email.trim();
    }
  }

  // 3. Search in cached live presence sessions (adminActivePresenceSessions)
  if (Array.isArray(adminActivePresenceSessions) && adminActivePresenceSessions.length > 0) {
    if (creatorUid && creatorUid !== "local" && creatorUid !== "anon") {
      const match = adminActivePresenceSessions.find((s) => s.uid === creatorUid && s.email);
      if (match && match.email) return match.email.trim();
    }
    const dmMatch = adminActivePresenceSessions.find((s) => s.activeRoom === roomCode && s.role === "Dungeon Master" && s.email);
    if (dmMatch && dmMatch.email) return dmMatch.email.trim();

    const roomMatch = adminActivePresenceSessions.find((s) => s.activeRoom === roomCode && s.email);
    if (roomMatch && roomMatch.email) return roomMatch.email.trim();
  }

  // 4. Query CODEX_PRESENCE members subcollection from Firestore
  if (db && creatorUid && creatorUid !== "local" && creatorUid !== "anon") {
    try {
      const snap = await db.collection("campaigns").doc("CODEX_PRESENCE").collection("members").limit(50).get();
      if (snap && !snap.empty) {
        let found = "";
        snap.forEach((doc) => {
          if (found) return;
          const d = doc.data() || {};
          const emailVal = (d.charClass && d.charClass.includes("@")) ? d.charClass.trim() : "";
          if (d.ownerUid === creatorUid && emailVal) {
            found = emailVal;
          } else if (d.charBackground === `Party: ${roomCode}` && d.charAlignment === "Dungeon Master" && emailVal) {
            found = emailVal;
          }
        });
        if (found) return found;
      }
    } catch (err) {
      console.warn("CODEX_PRESENCE owner email query err:", err);
    }
  }

  return "";
}

async function inspectAdminRoom(roomCode) {
  const drawer = document.getElementById("adminRoomDetailDrawer");
  const title = document.getElementById("adminDrawerTitle");
  const content = document.getElementById("adminDrawerContent");
  if (!drawer || !content) return;

  // Visual active highlight on clicked room item
  document.querySelectorAll(".admin-room-item").forEach(item => item.classList.remove("is-inspecting"));
  try {
    const escaped = (typeof CSS !== "undefined" && CSS.escape) ? CSS.escape(roomCode) : roomCode;
    const clickedBtn = document.querySelector(`.admin-inspect-room-btn[data-room="${escaped}"]`);
    if (clickedBtn) {
      const parentCard = clickedBtn.closest(".admin-room-item");
      if (parentCard) parentCard.classList.add("is-inspecting");
    }
  } catch (e) {
    console.warn("Could not highlight active room card:", e);
  }

  drawer.style.display = "block";
  if (title) title.textContent = `Inspecting Room: ${roomCode}`;
  content.innerHTML = `<div style="text-align:center; padding: 1.25rem; color: var(--text-dim);">Fetching live room data from Firestore...</div>`;
  drawer.scrollIntoView({ behavior: "smooth", block: "nearest" });
  showStatus(`Inspecting room ${roomCode}...`);

  if (!db) {
    content.innerHTML = `<div style="color: #f87171; padding: 0.5rem;">Firestore is not connected.</div>`;
    return;
  }

  try {
    const roomRef = db.collection("campaigns").doc(roomCode);
    const [roomDoc, membersSnap, chatSnap, handoutsSnap] = await Promise.all([
      roomRef.get().catch((err) => { console.warn("roomDoc fetch err:", err); return null; }),
      roomRef.collection("members").get().catch((err) => { console.warn("membersSnap fetch err:", err); return null; }),
      roomRef.collection("chat").limit(20).get().catch((err) => { console.warn("chatSnap fetch err:", err); return null; }),
      roomRef.collection("handouts").get().catch((err) => { console.warn("handoutsSnap fetch err:", err); return null; })
    ]);

    const roomData = roomDoc && roomDoc.exists ? roomDoc.data() : null;
    const members = [];
    if (membersSnap) {
      membersSnap.forEach((d) => members.push({ id: d.id, ...d.data() }));
    }
    const messages = [];
    if (chatSnap) {
      chatSnap.forEach((d) => messages.push({ id: d.id, ...d.data() }));
      messages.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }
    const handouts = [];
    if (handoutsSnap) {
      handoutsSnap.forEach((d) => handouts.push({ id: d.id, ...d.data() }));
    }

    const createdDate = roomData?.createdAt ? new Date(roomData.createdAt).toLocaleString() : "Active (Subcollections)";

    const ownerEmail = await resolveRoomOwnerEmail(roomCode, roomData);
    const isGuest = !ownerEmail;
    const ownerDisplay = ownerEmail || "Guest";

    let html = `
      <!-- Room Owner Banner -->
      <div style="background: rgba(0,0,0,0.35); padding: 0.65rem 0.85rem; border-radius: 6px; margin-bottom: 0.75rem; border: 1px solid var(--border-subtle); border-left: 3px solid ${isGuest ? 'var(--border-subtle)' : 'var(--accent-gold)'}; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
        <div>
          <span style="font-size:0.65rem; color:var(--text-dim); text-transform:uppercase; letter-spacing: 0.05em; font-weight: 600;">Room Owner</span><br>
          <div style="display: flex; align-items: center; gap: 0.45rem; margin-top: 0.15rem;">
            <strong style="color: ${isGuest ? 'var(--text-muted)' : '#60a5fa'}; font-size: 0.9rem; font-family: ${isGuest ? 'inherit' : 'monospace'};">
              ${escapeHtml(ownerDisplay)}
            </strong>
            ${isGuest ? '<span class="admin-badge-pill" style="color: var(--text-dim); background: rgba(255,255,255,0.06);">Guest (Not Logged In)</span>' : '<span class="admin-badge-pill" style="color: #4ade80; background: rgba(74,222,128,0.12);">Logged In</span>'}
          </div>
        </div>
        ${roomData?.creatorUid && roomData.creatorUid !== "local" ? `<span style="font-size: 0.68rem; color: var(--text-dim); font-family: monospace;">UID: ${escapeHtml(roomData.creatorUid.substring(0, 16))}...</span>` : ''}
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.5rem; margin-bottom: 0.75rem;">
        <div style="background: rgba(0,0,0,0.3); padding: 0.5rem; border-radius: 6px;">
          <span style="font-size:0.65rem; color:var(--text-dim); text-transform:uppercase;">Room Document</span><br>
          <strong style="color: ${roomDoc?.exists ? '#4ade80' : '#fbbf24'};">${roomDoc?.exists ? 'Verified Active' : 'Virtual Session'}</strong>
        </div>
        <div style="background: rgba(0,0,0,0.3); padding: 0.5rem; border-radius: 6px;">
          <span style="font-size:0.65rem; color:var(--text-dim); text-transform:uppercase;">Registered Members</span><br>
          <strong style="color: #60a5fa;">${members.length} player(s)</strong>
        </div>
        <div style="background: rgba(0,0,0,0.3); padding: 0.5rem; border-radius: 6px;">
          <span style="font-size:0.65rem; color:var(--text-dim); text-transform:uppercase;">Loot Handouts</span><br>
          <strong style="color: var(--accent-gold);">${handouts.length} item(s)</strong>
        </div>
        <div style="background: rgba(0,0,0,0.3); padding: 0.5rem; border-radius: 6px;">
          <span style="font-size:0.65rem; color:var(--text-dim); text-transform:uppercase;">Created Date</span><br>
          <span style="font-size:0.75rem;">${escapeHtml(createdDate)}</span>
        </div>
      </div>
    `;

    // Members list
    html += `<h5 style="margin: 0.5rem 0 0.25rem 0; font-size: 0.78rem; text-transform: uppercase; color: var(--accent-gold);">Party Members (${members.length})</h5>`;
    if (members.length === 0) {
      html += `<p style="font-size:0.75rem; color:var(--text-muted); margin:0 0 0.5rem;">No members currently registered in this room.</p>`;
    } else {
      html += `<div style="display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.75rem;">`;
      members.forEach((m) => {
        const hpCur = m.hp?.cur !== undefined ? m.hp.cur : "-";
        const hpMax = m.hp?.max !== undefined ? m.hp.max : "-";
        const ac = m.ac !== undefined ? m.ac : "-";
        const charCls = [m.charClass, m.level ? `Lvl ${m.level}` : ""].filter(Boolean).join(" ");
        html += `
          <div style="display: flex; justify-content: space-between; align-items: center; background: rgba(0,0,0,0.25); padding: 0.45rem 0.65rem; border-radius: 4px; border: 1px solid var(--border-subtle);">
            <div>
              <strong style="color: var(--text-main);">${escapeHtml(m.name || "Unnamed Adventurer")}</strong>
              <span style="font-size: 0.7rem; color: var(--text-dim); margin-left: 0.4rem;">${escapeHtml(charCls || "Adventurer")}</span>
            </div>
            <div style="font-size: 0.74rem; font-family: 'JetBrains Mono', monospace;">
              <span style="color: #4ade80;">HP: ${hpCur}/${hpMax}</span> &bull; <span>AC: ${ac}</span>
            </div>
          </div>
        `;
      });
      html += `</div>`;
    }

    // Recent Chat preview
    html += `<h5 style="margin: 0.5rem 0 0.25rem 0; font-size: 0.78rem; text-transform: uppercase; color: var(--accent-gold);">Recent Chat Messages (${messages.length})</h5>`;
    if (messages.length === 0) {
      html += `<p style="font-size:0.75rem; color:var(--text-muted); margin:0 0 0.5rem;">No chat messages recorded.</p>`;
    } else {
      html += `<div style="display: flex; flex-direction: column; gap: 0.25rem; max-height: 140px; overflow-y: auto; background: rgba(0,0,0,0.3); padding: 0.5rem; border-radius: 6px; font-size: 0.74rem;">`;
      messages.slice(0, 10).forEach((msg) => {
        const time = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : "";
        html += `
          <div>
            <span style="color: var(--accent-gold); font-weight: 700;">${escapeHtml(msg.senderName || "Unknown")}:</span>
            <span style="color: var(--text-main); margin-left: 0.3rem;">${escapeHtml((msg.text || "").substring(0, 90))}</span>
            <span style="color: var(--text-dim); font-size: 0.65rem; margin-left: 0.4rem;">${escapeHtml(time)}</span>
          </div>
        `;
      });
      html += `</div>`;
    }

    // Direct Action Buttons
    html += `
      <div style="display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.75rem; flex-wrap: wrap;">
        <button type="button" class="btn btn-gold-subtle btn-xs admin-open-chat-room-btn" data-room="${escapeHtml(roomCode)}">Open Chat</button>
        <button type="button" class="btn red btn-xs admin-delete-room-btn" data-room="${escapeHtml(roomCode)}">Purge Room</button>
      </div>
    `;

    content.innerHTML = html;
  } catch (err) {
    console.error("Inspect room error:", err);
    content.innerHTML = `<div style="color: #f87171; padding: 0.5rem;">Failed to inspect room: ${escapeHtml(err.message)}</div>`;
  }
}

async function deleteAdminRoom(roomCode) {
  if (!roomCode) return;
  const cleanCode = roomCode.trim().toUpperCase();

  const ok = await openConfirmModalAsync({
    title: "Purge Campaign Room",
    message: `Are you sure you want to permanently purge room "${cleanCode}"? All members, chat messages, and loot will be removed.`,
    confirmLabel: "Purge Room"
  });
  if (!ok) return;

  showStatus(`Purging campaign room "${cleanCode}"...`);

  // 1. Mark as purged locally immediately
  addPurgedRoom(cleanCode);
  removeCreatedRoom(cleanCode);
  removeRecentRoom(cleanCode);

  // 2. Clear current sessions if this room was active
  if (connectedCampaignRoom && connectedCampaignRoom.trim().toUpperCase() === cleanCode) {
    leaveCampaignRoom();
  }
  if (activeDMRoomCode && activeDMRoomCode.trim().toUpperCase() === cleanCode) {
    activeDMRoomCode = "";
    localStorage.removeItem(DM_ROOM_KEY);
  }
  if (activeChatRoomOverride && activeChatRoomOverride.trim().toUpperCase() === cleanCode) {
    activeChatRoomOverride = null;
    updateAdminChatBarUI();
  }

  // 3. Immediately close detail drawer if it was inspecting this room
  const drawer = document.getElementById("adminRoomDetailDrawer");
  if (drawer) drawer.style.display = "none";

  // 4. Immediately remove any corresponding DOM cards for instant responsive feedback
  document.querySelectorAll(".admin-room-item").forEach((card) => {
    const codeEl = card.querySelector(".admin-room-code");
    if (codeEl && codeEl.textContent.trim().toUpperCase() === cleanCode) {
      card.style.transition = "opacity 0.25s, transform 0.25s";
      card.style.opacity = "0";
      card.style.transform = "scale(0.95)";
      setTimeout(() => card.remove(), 250);
    }
  });

  try {
    if (db) {
      // 5. Purge subcollections and parent room doc in Firestore
      const roomRef = db.collection("campaigns").doc(cleanCode);

      const [membersSnap, chatSnap, handoutsSnap] = await Promise.all([
        roomRef.collection("members").get().catch(() => null),
        roomRef.collection("chat").get().catch(() => null),
        roomRef.collection("handouts").get().catch(() => null)
      ]);

      if (membersSnap && !membersSnap.empty) {
        const batch1 = db.batch();
        membersSnap.docs.forEach((d) => batch1.delete(d.ref));
        await batch1.commit().catch((e) => console.warn("Members purge note:", e));
      }

      if (chatSnap && !chatSnap.empty) {
        const batch2 = db.batch();
        chatSnap.docs.forEach((d) => batch2.delete(d.ref));
        await batch2.commit().catch((e) => console.warn("Chat purge note:", e));
      }

      if (handoutsSnap && !handoutsSnap.empty) {
        const batch3 = db.batch();
        handoutsSnap.docs.forEach((d) => batch3.delete(d.ref));
        await batch3.commit().catch((e) => console.warn("Handouts purge note:", e));
      }

      // 6. Delete the parent room document
      await roomRef.delete().catch((e) => console.warn("Parent room doc delete note:", e));

      // 7. Sync purged record to cloud registry so it never reappears
      await syncPurgedRoomsToCloud(cleanCode);
    }

    showStatus(`Room "${cleanCode}" successfully purged.`);
    await loadAdminCampaigns();
  } catch (err) {
    console.error("Purge room error:", err);
    showStatus(`Room "${cleanCode}" purged locally (${err.message})`, 4000);
    await loadAdminCampaigns();
  }
}

function formatDateTimeLocal(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

let globalNoticeCountdownTimer = null;
let globalNoticeUnsubscribe = null;
let activeTopNoticeData = null;

function initGlobalSiteNoticeListener() {
  if (!db) return;
  if (globalNoticeUnsubscribe) return;

  globalNoticeUnsubscribe = db.collection("campaigns")
    .doc("CODEX_GLOBAL_SYSTEM")
    .collection("handouts")
    .doc("global_notice")
    .onSnapshot((docSnap) => {
      if (!docSnap.exists) {
        dismissGlobalSiteNotice(false);
        updateAdminNoticeUI(null);
        return;
      }

      const handoutData = docSnap.data();
      if (!handoutData || !handoutData.isShared || !handoutData.content) {
        dismissGlobalSiteNotice(false);
        updateAdminNoticeUI(null);
        return;
      }

      let data;
      try {
        data = JSON.parse(handoutData.content);
      } catch (e) {
        data = null;
      }

      if (!data || data.cleared) {
        dismissGlobalSiteNotice(false);
        updateAdminNoticeUI(null);
        return;
      }

      activeTopNoticeData = data;
      updateAdminNoticeUI(data);

      const now = Date.now();
      const expiresAt = data.expiresAt || 0;
      const remainingMs = expiresAt - now;

      if (remainingMs <= 0) {
        dismissGlobalSiteNotice(false);
        return;
      }

      // Check if user dismissed this specific notice ID in this browser session
      if (sessionStorage.getItem("dismissed_notice_" + data.id)) {
        return;
      }

      renderGlobalSiteNoticeBanner(data, remainingMs);
    }, (err) => {
      console.warn("Global notice listener error:", err);
    });
}

function renderGlobalSiteNoticeBanner(data, remainingMs) {
  const banner = document.getElementById("globalSiteNoticeBanner");
  const msgEl = document.getElementById("globalNoticeMessage");
  const tagEl = document.getElementById("globalNoticeTag");
  const iconEl = document.getElementById("globalNoticeIcon");
  const timerEl = document.getElementById("globalNoticeTimer");
  const progBar = document.getElementById("globalNoticeProgressBar");
  if (!banner || !msgEl) return;

  if (globalNoticeCountdownTimer) {
    clearInterval(globalNoticeCountdownTimer);
    globalNoticeCountdownTimer = null;
  }

  banner.className = `global-site-notice-banner notice-style-${data.style || 'gold'}`;
  if (msgEl) msgEl.textContent = data.text || "System Notice";
  if (tagEl) tagEl.textContent = data.tag || "System Alert";
  if (iconEl) {
    if (data.style === "warning") {
      iconEl.innerHTML = `<svg class="notice-svg-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
    } else {
      iconEl.innerHTML = `<svg class="notice-svg-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 11 18-5v12L3 14v-3z"></path><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"></path></svg>`;
    }
  }

  banner.style.display = "block";
  document.body.classList.add("has-global-notice");

  const totalDurationMs = Math.max(1000, (data.durationSeconds || 15) * 1000);
  const expiresAt = data.expiresAt || (Date.now() + remainingMs);

  function updateTicker() {
    const now = Date.now();
    const leftMs = Math.max(0, expiresAt - now);
    const leftSec = Math.ceil(leftMs / 1000);

    if (timerEl) {
      if (leftSec >= 86400) {
        const d = Math.floor(leftSec / 86400);
        const h = Math.floor((leftSec % 86400) / 3600);
        timerEl.textContent = `${d}d ${h}h`;
      } else if (leftSec >= 3600) {
        const h = Math.floor(leftSec / 3600);
        const m = Math.floor((leftSec % 3600) / 60);
        timerEl.textContent = `${h}h ${m}m`;
      } else if (leftSec >= 60) {
        const m = Math.floor(leftSec / 60);
        const s = leftSec % 60;
        timerEl.textContent = `${m}m ${s}s`;
      } else {
        timerEl.textContent = `${leftSec}s`;
      }
    }
    if (progBar) {
      const pct = Math.max(0, Math.min(100, (leftMs / totalDurationMs) * 100));
      progBar.style.width = `${pct}%`;
    }

    if (leftMs <= 0) {
      dismissGlobalSiteNotice(false);
    }
  }

  updateTicker();
  globalNoticeCountdownTimer = setInterval(updateTicker, 250);
}

function dismissGlobalSiteNotice(remember = true) {
  if (globalNoticeCountdownTimer) {
    clearInterval(globalNoticeCountdownTimer);
    globalNoticeCountdownTimer = null;
  }
  const banner = document.getElementById("globalSiteNoticeBanner");
  if (banner) {
    banner.style.display = "none";
  }
  document.body.classList.remove("has-global-notice");
  if (remember && activeTopNoticeData && activeTopNoticeData.id) {
    try {
      sessionStorage.setItem("dismissed_notice_" + activeTopNoticeData.id, "true");
    } catch (e) {}
  }
}

async function clearActiveTopNoticeBanner() {
  if (!isAdminSession()) return;
  if (!db) return;
  try {
    await db.collection("campaigns").doc("CODEX_GLOBAL_SYSTEM").collection("handouts").doc("global_notice").set({
      id: "global_notice",
      title: "Notice Dismissed",
      type: "system",
      author: "Admin",
      content: JSON.stringify({ cleared: true, expiresAt: 0 }),
      isShared: false,
      updatedAt: Date.now()
    }, { merge: true });
    dismissGlobalSiteNotice(false);
    showStatus("Cleared top website notice banner.");
  } catch (err) {
    console.error("Clear banner error:", err);
    showStatus("Could not clear banner: " + err.message);
  }
}

function updateAdminNoticeUI(data) {
  const summaryEl = document.getElementById("adminActiveNoticeSummary");
  const clearBtn = document.getElementById("adminClearTopNoticeBtn");
  if (!summaryEl) return;

  if (!data || !data.expiresAt || data.expiresAt <= Date.now()) {
    summaryEl.textContent = "No active top notice banner.";
    if (clearBtn) clearBtn.style.display = "none";
    return;
  }

  const leftSec = Math.max(0, Math.ceil((data.expiresAt - Date.now()) / 1000));
  const endDateStr = new Date(data.expiresAt).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
  let remainStr = `${leftSec}s`;
  if (leftSec >= 86400) {
    const d = Math.floor(leftSec / 86400);
    const h = Math.floor((leftSec % 86400) / 3600);
    remainStr = `${d}d ${h}h`;
  } else if (leftSec >= 3600) {
    const h = Math.floor(leftSec / 3600);
    const m = Math.floor((leftSec % 3600) / 60);
    remainStr = `${h}h ${m}m`;
  } else if (leftSec >= 60) {
    const m = Math.floor(leftSec / 60);
    const s = leftSec % 60;
    remainStr = `${m}m ${s}s`;
  }

  summaryEl.innerHTML = `<span style="color: #34d399; font-weight:700;">Active Top Banner (ends ${endDateStr} · ${remainStr} left):</span> "${escapeHtml((data.text || '').substring(0, 45))}${data.text && data.text.length > 45 ? '...' : ''}"`;
  if (clearBtn) clearBtn.style.display = "inline-block";
}

async function sendAdminBroadcast(e) {
  if (e && e.preventDefault) e.preventDefault();

  if (!isAdminSession()) {
    showStatus("Unauthorized broadcast attempt.");
    return;
  }

  const targetSelect = document.getElementById("adminBroadcastTarget")?.value || "current";
  const customRoomInput = document.getElementById("adminCustomRoomCode")?.value?.trim().toUpperCase();
  const style = document.getElementById("adminBroadcastStyle")?.value || "system";
  const textInput = document.getElementById("adminBroadcastText");
  const rawText = textInput ? textInput.value.trim() : "";

  if (!rawText) {
    showStatus("Please enter the announcement text to broadcast.", 3500);
    return;
  }

  if (!db) {
    showStatus("Database offline. Broadcast could not be sent.");
    return;
  }

  // 1. TOP WEBSITE NOTICE BANNER BROADCAST (ALL SITE VISITORS)
  if (targetSelect === "top_banner") {
    const endInput = document.getElementById("adminNoticeEndTime");
    let expiresAt = 0;
    if (endInput && endInput.value) {
      const parsed = new Date(endInput.value).getTime();
      if (!isNaN(parsed) && parsed > Date.now()) {
        expiresAt = parsed;
      }
    }

    let durSec = 15;
    if (expiresAt > Date.now()) {
      durSec = Math.max(1, Math.round((expiresAt - Date.now()) / 1000));
    } else {
      // If no time period is specified or an expired time is picked, default to 15 seconds
      durSec = 15;
      expiresAt = Date.now() + 15000;
    }

    let tag = "System Notice";
    let icon = "";
    let noticeStyle = "info";

    if (style === "dm") {
      tag = "Admin Decree";
      icon = "";
      noticeStyle = "gold";
    } else if (style === "maint") {
      tag = "Maintenance Alert";
      icon = "";
      noticeStyle = "warning";
    }

    const timeDesc = durSec >= 3600
      ? `until ${new Date(expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      : `for ${durSec}s`;
    showStatus(`Broadcasting top website notice ${timeDesc}...`);

    try {
      const noticePayload = {
        id: "notice_" + Date.now(),
        text: rawText,
        tag: tag,
        icon: icon,
        style: noticeStyle,
        durationSeconds: durSec,
        createdAt: Date.now(),
        expiresAt: expiresAt
      };

      const handoutPayload = {
        id: "global_notice",
        title: (rawText || "System Notice").substring(0, 150),
        type: "system",
        author: "Admin",
        content: JSON.stringify(noticePayload),
        isShared: true,
        updatedAt: Date.now()
      };

      await db.collection("campaigns").doc("CODEX_GLOBAL_SYSTEM").collection("handouts").doc("global_notice").set(handoutPayload);

      if (textInput) textInput.value = "";
      if (endInput) endInput.value = "";
      showStatus(`Top website notice live ${timeDesc}!`);
    } catch (err) {
      console.error("Top banner broadcast failed:", err);
      showStatus("Broadcast failed: " + err.message);
    }
    return;
  }

  let targetRooms = [];
  if (targetSelect === "current") {
    const cur = connectedCampaignRoom || activeDMRoomCode;
    if (!cur) {
      showStatus("You are not currently connected to any campaign room. Choose 'Specific Room Code' or 'All Active Campaign Rooms'.", 4200);
      return;
    }
    targetRooms.push(cur);
  } else if (targetSelect === "custom") {
    if (!customRoomInput) {
      showStatus("Please enter the specific room code to broadcast to.", 3500);
      return;
    }
    targetRooms.push(customRoomInput);
  } else if (targetSelect === "all") {
    const set = new Set();
    getCreatedRooms().forEach((r) => set.add(r));
    getRecentRooms().forEach((r) => set.add(r));
    if (connectedCampaignRoom) set.add(connectedCampaignRoom);
    if (activeDMRoomCode) set.add(activeDMRoomCode);
    if (db) {
      try {
        const snap = await db.collection("campaigns").limit(50).get();
        snap.forEach((doc) => {
          const code = doc.id;
          if (code === "CODEX_PRESENCE" || code === "CODEX_GLOBAL_SYSTEM" || code === "GLOBAL_PRESENCE" || code === "GLOBAL_SYSTEM" || code.startsWith("__")) return;
          set.add(code);
        });
      } catch (err) {}
    }
    set.delete("CODEX_PRESENCE");
    set.delete("CODEX_GLOBAL_SYSTEM");
    set.delete("GLOBAL_PRESENCE");
    set.delete("GLOBAL_SYSTEM");
    targetRooms = Array.from(set);
    if (targetRooms.length === 0) {
      showStatus("No active campaign rooms found to broadcast to.", 3500);
      return;
    }
  }

  let formattedText = rawText;
  let senderName = "Master Admin";
  if (style === "system") {
    senderName = "System Alert";
    formattedText = `[SYSTEM NOTICE]: ${rawText}`;
  } else if (style === "maint") {
    senderName = "Maintenance Notice";
    formattedText = `[SCHEDULED MAINTENANCE]: ${rawText}`;
  } else {
    senderName = "Master Admin";
    formattedText = `[ADMIN DECREE]: ${rawText}`;
  }

  showStatus(`Transmitting broadcast to ${targetRooms.length} room(s)...`);

  if (!db) {
    showStatus("Database offline. Broadcast could not be sent.");
    return;
  }

  let successCount = 0;
  for (const roomCode of targetRooms) {
    try {
      await db.collection("campaigns").doc(roomCode).collection("chat").add({
        senderId: "system",
        senderName: senderName,
        isDM: false,
        type: "system",
        text: formattedText,
        timestamp: Date.now()
      });
      successCount++;
    } catch (err) {
      console.warn(`Failed to broadcast to ${roomCode}:`, err);
    }
  }

  if (textInput) textInput.value = "";
  showStatus(`Broadcast successfully sent to ${successCount} party room(s)!`);
}

async function spawnAdminItem(e) {
  if (e && e.preventDefault) e.preventDefault();

  if (!isAdminSession()) {
    showStatus("Unauthorized item dispenser attempt.");
    return;
  }

  const roomInput = document.getElementById("adminDispenserRoom")?.value?.trim().toUpperCase();
  const targetRoom = roomInput || connectedCampaignRoom || activeDMRoomCode;
  if (!targetRoom) {
    showStatus("Please enter or connect to a campaign room to bestow items into.", 3800);
    return;
  }

  const name = document.getElementById("adminDispenserName")?.value?.trim() || "Mystic Relic";
  const type = document.getElementById("adminDispenserType")?.value || "item";
  const dmgVal = document.getElementById("adminDispenserDmg")?.value?.trim() || "";
  const recipient = document.getElementById("adminDispenserRecipient")?.value?.trim() || "all";
  const notes = document.getElementById("adminDispenserNotes")?.value?.trim() || "";

  if (!db) {
    showStatus("Database offline. Cannot bestow items.");
    return;
  }

  showStatus(`Bestowing "${name}" to room ${targetRoom}...`);

  const handoutId = "admin_loot_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6);

  let itemPayload = null;
  let coinsPayload = null;
  let maxClaims = 1;

  if (type === "weapon") {
    itemPayload = {
      name: name,
      dmg: dmgVal || "1d8",
      type: "Melee Weapon",
      notes: notes,
      qty: 1,
      isWeapon: true
    };
    maxClaims = 1;
  } else if (type === "coin") {
    coinsPayload = {
      gp: parseInt(dmgVal, 10) || 500,
      pp: 50,
      sp: 100,
      ep: 0,
      cp: 0
    };
    maxClaims = 1;
  } else {
    const qty = parseInt(dmgVal, 10) || 1;
    itemPayload = {
      name: name,
      qty: qty,
      weight: 1,
      isWeapon: false
    };
    maxClaims = Math.max(1, qty);
  }

  const handoutObj = {
    id: handoutId,
    title: name,
    type: type,
    recipient: recipient,
    recipientId: "all",
    claimedBy: [],
    claimedCount: 0,
    maxClaims: maxClaims,
    author: "Master Admin",
    date: new Date().toLocaleDateString(),
    imageUrl: "",
    content: notes,
    item: itemPayload,
    coins: coinsPayload,
    isShared: true,
    updatedAt: Date.now()
  };

  try {
    // 1. Add to handouts subcollection
    await db.collection("campaigns").doc(targetRoom).collection("handouts").doc(handoutId).set(handoutObj);

    // 2. Announce in chat
    await db.collection("campaigns").doc(targetRoom).collection("chat").add({
      senderId: "master_admin",
      senderName: "Master Admin",
      isDM: true,
      type: "handout",
      text: `Master Admin bestowed handout: "${name}"`,
      payload: { id: handoutId, title: name, type: type, recipient: recipient },
      timestamp: Date.now()
    });

    showStatus(`Successfully spawned "${name}" in ${targetRoom}!`);

    // Reset fields to custom
    const presetSelect = document.getElementById("adminPresetSelect");
    if (presetSelect) presetSelect.value = "custom";
    const nameInput = document.getElementById("adminDispenserName");
    if (nameInput) nameInput.value = "";
    const dmgInput = document.getElementById("adminDispenserDmg");
    if (dmgInput) dmgInput.value = "";
    const notesInput = document.getElementById("adminDispenserNotes");
    if (notesInput) notesInput.value = "";
  } catch (err) {
    console.error("Spawn item error:", err);
    showStatus(`Failed to spawn item: ${err.message}`, 4000);
  }
}

async function benchmarkFirestoreLatency() {
  const resultEl = document.getElementById("adminPingResult");
  if (resultEl) {
    resultEl.textContent = "Pinging Firestore...";
    resultEl.style.color = "var(--accent-gold)";
  }

  const start = performance.now();
  try {
    if (!db) throw new Error("Database SDK offline");
    await db.collection("campaigns").limit(1).get();
    const elapsed = Math.round(performance.now() - start);
    if (resultEl) {
      resultEl.textContent = `Latency: ${elapsed} ms (Healthy)`;
      resultEl.style.color = elapsed < 400 ? "#4ade80" : "var(--accent-gold)";
    }
    showStatus(`Firestore benchmark: ${elapsed} ms`);
  } catch (err) {
    const elapsed = Math.round(performance.now() - start);
    if (resultEl) {
      resultEl.textContent = `Error (${elapsed} ms): ${err.message}`;
      resultEl.style.color = "#f87171";
    }
    showStatus(`Database ping error: ${err.message}`, 4000);
  }
}

function exportMasterJsonDump() {
  const dump = {
    archiveDate: new Date().toISOString(),
    primaryAdmin: PRIMARY_ADMIN_EMAIL,
    additionalAdmins: additionalAdminEmails,
    currentUser: auth?.currentUser ? {
      email: auth.currentUser.email,
      uid: auth.currentUser.uid,
      isAnonymous: auth.currentUser.isAnonymous
    } : null,
    storage: {}
  };

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    try {
      dump.storage[key] = JSON.parse(localStorage.getItem(key));
    } catch (e) {
      dump.storage[key] = localStorage.getItem(key);
    }
  }

  const jsonString = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dump, null, 2));
  const dlAnchor = document.createElement("a");
  dlAnchor.setAttribute("href", jsonString);
  dlAnchor.setAttribute("download", `codex_admin_backup_${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(dlAnchor);
  dlAnchor.click();
  dlAnchor.remove();

  showStatus("Master JSON archive downloaded!");
}

function renderAdminEmailsList() {
  const listEl = document.getElementById("adminEmailsList");
  if (!listEl) return;

  let html = `
    <span class="admin-email-pill primary">
      <span>${escapeHtml(PRIMARY_ADMIN_EMAIL)}</span>
      <span style="font-size:0.65rem; opacity:0.8;">(Owner)</span>
    </span>
  `;

  additionalAdminEmails.forEach((email) => {
    html += `
      <span class="admin-email-pill secondary">
        <span>${escapeHtml(email)}</span>
        <button type="button" class="admin-remove-email-btn" data-email="${escapeHtml(email)}" title="Remove administrator access">&times;</button>
      </span>
    `;
  });

  listEl.innerHTML = html;
}

function addAdditionalAdminEmail(rawEmail) {
  if (!rawEmail) return;
  const email = rawEmail.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    showStatus("Please enter a valid email address.", 3500);
    return;
  }
  if (email === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    showStatus("This email is already the permanent Master Owner.", 3500);
    return;
  }
  if (additionalAdminEmails.map((e) => e.toLowerCase()).includes(email)) {
    showStatus("This email is already in the trusted administrator list.", 3500);
    return;
  }

  additionalAdminEmails.push(email);
  try {
    localStorage.setItem("codex_admin_emails", JSON.stringify(additionalAdminEmails));
  } catch (err) {}

  renderAdminEmailsList();
  showStatus(`Added ${email} to admin list.`);
  updateAuthUI(auth?.currentUser);
}

function removeAdditionalAdminEmail(email) {
  if (!email) return;
  const target = email.trim().toLowerCase();
  additionalAdminEmails = additionalAdminEmails.filter((e) => e.toLowerCase() !== target);
  try {
    localStorage.setItem("codex_admin_emails", JSON.stringify(additionalAdminEmails));
  } catch (err) {}

  renderAdminEmailsList();
  showStatus(`Removed ${target} from admin list.`);
  updateAuthUI(auth?.currentUser);
}

function initAdminPanel() {
  // Preset selector auto-fill
  const presetSelect = document.getElementById("adminPresetSelect");
  if (presetSelect) {
    presetSelect.addEventListener("change", (e) => {
      const val = e.target.value;
      const nameInput = document.getElementById("adminDispenserName");
      const typeSelect = document.getElementById("adminDispenserType");
      const dmgInput = document.getElementById("adminDispenserDmg");
      const notesInput = document.getElementById("adminDispenserNotes");

      if (val === "vorpal") {
        if (nameInput) nameInput.value = "Vorpal Greatsword (+3)";
        if (typeSelect) typeSelect.value = "weapon";
        if (dmgInput) dmgInput.value = "2d6+3 Slashing";
        if (notesInput) notesInput.value = "Requires Attunement. You gain a +3 bonus to attack and damage rolls made with this magic weapon. When you roll a 20 on an attack roll, you cut off one of the creature's heads.";
      } else if (val === "flametongue") {
        if (nameInput) nameInput.value = "Flame Tongue Longsword";
        if (typeSelect) typeSelect.value = "weapon";
        if (dmgInput) dmgInput.value = "1d8 Slashing + 2d6 Fire";
        if (notesInput) notesInput.value = "Requires Attunement. Bonus action speaks the command word to ignite the blade. Deals an extra 2d6 fire damage on hit and sheds bright light in a 40-foot radius.";
      } else if (val === "potions") {
        if (nameInput) nameInput.value = "Potion of Superior Healing (x5)";
        if (typeSelect) typeSelect.value = "item";
        if (dmgInput) dmgInput.value = "5";
        if (notesInput) notesInput.value = "Potion (Rare). Drinking this crimson potion regains 8d4 + 8 hit points. Bundle of 5 vials in a protective leather pouch.";
      } else if (val === "bag") {
        if (nameInput) nameInput.value = "Bag of Holding";
        if (typeSelect) typeSelect.value = "item";
        if (dmgInput) dmgInput.value = "1";
        if (notesInput) notesInput.value = "Wondrous Item (Uncommon). Holds up to 500 pounds and 64 cubic feet of volume while weighing only 15 pounds.";
      } else if (val === "goldchest") {
        if (nameInput) nameInput.value = "Hoard Treasure Chest";
        if (typeSelect) typeSelect.value = "coin";
        if (dmgInput) dmgInput.value = "500";
        if (notesInput) notesInput.value = "An iron-bound dwarven chest filled with 500 GP, 50 PP, and 100 SP.";
      }
    });
  }

  // Broadcast target selector toggle custom room code & end time inputs
  const targetSelect = document.getElementById("adminBroadcastTarget");
  if (targetSelect) {
    const updateBroadcastInputs = () => {
      const val = targetSelect.value;
      const customWrap = document.getElementById("adminCustomRoomCodeWrap");
      const endWrap = document.getElementById("adminNoticeEndTimeWrap") || document.getElementById("adminNoticeDurationWrap");
      const textInput = document.getElementById("adminBroadcastText");

      if (endWrap) endWrap.style.display = val === "top_banner" ? "block" : "none";
      if (customWrap) customWrap.style.display = val === "custom" ? "block" : "none";
      if (textInput) {
        textInput.placeholder = val === "top_banner"
          ? "Type notice to display at the top of the website for all visitors..."
          : "Type system announcement text here...";
      }
    };
    targetSelect.addEventListener("change", updateBroadcastInputs);
    updateBroadcastInputs();
  }

  // Form submit listeners
  const broadcastForm = document.getElementById("adminBroadcastForm");
  if (broadcastForm) {
    broadcastForm.addEventListener("submit", sendAdminBroadcast);
  }

  const dispenserForm = document.getElementById("adminDispenserForm");
  if (dispenserForm) {
    dispenserForm.addEventListener("submit", spawnAdminItem);
  }

  renderAdminEmailsList();
}

/* ==========================================================================
   MODERN VIRTUAL TABLETOP (MAP) ENGINE
   Native Owlbear-style Battlemap with Fog of War, Tokens, Status Rings,
   Mount Attachments, Drawings, Measurement, Notes, Dice Tray & Initiative
   ========================================================================== */

const MAP_REGISTRY_KEY = "codex_saved_maps_registry_v2";
const MAP_STATE_PREFIX = "codex_map_state_";
const MAP_LAST_ID_KEY = "codex_last_active_map_id";
const MAP_PLAYER_COLOR_KEY = "codex_map_player_color_v2";

const MAP_SCENE_CATALOG = {
  forest_ambush: {
    title: "Woodland Road & River",
    color: "#2e7d32",
    desc: "Forest trail, river crossing & boulders",
    cols: 26,
    rows: 18
  },
  dungeon_crypt: {
    title: "Stone Dungeon Crypt",
    color: "#546e7a",
    desc: "Carved stone halls, pillars & ritual chamber",
    cols: 26,
    rows: 18
  },
  grassland: {
    title: "Open Grassland Field",
    color: "#43a047",
    desc: "Lush green wilderness battlemat",
    cols: 26,
    rows: 18
  },
  tavern_inn: {
    title: "Tavern Common Room",
    color: "#b45309",
    desc: "Wooden tables, hearth fire & bar counter",
    cols: 24,
    rows: 16
  },
  magma_cavern: {
    title: "Volcanic Cavern",
    color: "#c2410c",
    desc: "Lava rivers & obsidian islands",
    cols: 28,
    rows: 18
  },
  arcane_sanctum: {
    title: "Astral Sanctum",
    color: "#7e22ce",
    desc: "Starfield void, rune circle & obelisks",
    cols: 24,
    rows: 18
  },
  pirate_galleon: {
    title: "High Seas Galleon",
    color: "#0369a1",
    desc: "Wooden ship deck, masts & open ocean",
    cols: 28,
    rows: 18
  },
  parchment_mat: {
    title: "Classic Parchment Grid",
    color: "#d4a373",
    desc: "Warm vintage tabletop parchment mat",
    cols: 26,
    rows: 18
  },
  dark_slate: {
    title: "Dark Slate Grid",
    color: "#334155",
    desc: "Clean modern minimalist dark grid",
    cols: 26,
    rows: 18
  }
};

const MAP_CONDITIONS = {
  blinded: { label: "Blinded", color: "#64748b", abbr: "BLN" },
  charmed: { label: "Charmed", color: "#ec4899", abbr: "CHM" },
  deafened: { label: "Deafened", color: "#94a3b8", abbr: "DEF" },
  frightened: { label: "Frightened", color: "#f59e0b", abbr: "FRG" },
  grappled: { label: "Grappled", color: "#b45309", abbr: "GRP" },
  incapacitated: { label: "Incapacitated", color: "#881337", abbr: "INC" },
  invisible: { label: "Invisible", color: "#06b6d4", abbr: "INV" },
  paralyzed: { label: "Paralyzed", color: "#eab308", abbr: "PAR" },
  petrified: { label: "Petrified", color: "#78716c", abbr: "PET" },
  poisoned: { label: "Poisoned", color: "#22c55e", abbr: "POI" },
  prone: { label: "Prone", color: "#a16207", abbr: "PRN" },
  restrained: { label: "Restrained", color: "#dc2626", abbr: "RES" },
  stunned: { label: "Stunned", color: "#facc15", abbr: "STN" },
  unconscious: { label: "Unconscious", color: "#991b1b", abbr: "UNC" },
  exhaustion: { label: "Exhaustion", color: "#d97706", abbr: "EXH" },
  concentration: { label: "Concentration", color: "#0284c7", abbr: "CON" },
  blessed: { label: "Blessed", color: "#fbbf24", abbr: "BLS" },
  hexed: { label: "Hexed", color: "#a855f7", abbr: "HEX" },
  target: { label: "Target", color: "#ef4444", abbr: "TAR" },
  raging: { label: "Raging", color: "#ea580c", abbr: "RAG" },
  dodging: { label: "Dodging", color: "#14b8a6", abbr: "DOD" },
  hidden: { label: "Hidden", color: "#6366f1", abbr: "HID" }
};

const MAP_PRESET_TOKENS = {
  // NPCs
  warrior: { name: "Warrior", monogram: "WAR", size: 1, cat: "character", layer: "character", color: "#3b82f6" },
  mage: { name: "Mage", monogram: "MAG", size: 1, cat: "character", layer: "character", color: "#8b5cf6" },
  rogue: { name: "Rogue", monogram: "ROG", size: 1, cat: "character", layer: "character", color: "#10b981" },
  cleric: { name: "Cleric", monogram: "CLR", size: 1, cat: "character", layer: "character", color: "#f59e0b" },
  paladin: { name: "Paladin", monogram: "PAL", size: 1, cat: "character", layer: "character", color: "#eab308" },
  ranger: { name: "Ranger", monogram: "RNG", size: 1, cat: "character", layer: "character", color: "#22c55e" },
  bard: { name: "Bard", monogram: "BRD", size: 1, cat: "character", layer: "character", color: "#ec4899" },
  monk: { name: "Monk", monogram: "MNK", size: 1, cat: "character", layer: "character", color: "#06b6d4" },
  druid: { name: "Druid", monogram: "DRD", size: 1, cat: "character", layer: "character", color: "#15803d" },
  warlock: { name: "Warlock", monogram: "WLK", size: 1, cat: "character", layer: "character", color: "#7e22ce" },

  // Monsters
  owlbear: { name: "Owlbear", monogram: "OWL", size: 2, cat: "monster", layer: "character", color: "#d97706" },
  dragon: { name: "Red Dragon", monogram: "DRG", size: 3, cat: "monster", layer: "character", color: "#ef4444" },
  goblin: { name: "Goblin", monogram: "GOB", size: 1, cat: "monster", layer: "character", color: "#16a34a" },
  skeleton: { name: "Skeleton", monogram: "SKL", size: 1, cat: "monster", layer: "character", color: "#94a3b8" },
  orc: { name: "Orc", monogram: "ORC", size: 1, cat: "monster", layer: "character", color: "#ea580c" },
  beholder: { name: "Beholder", monogram: "BEH", size: 2, cat: "monster", layer: "character", color: "#9333ea" },
  lich: { name: "Lich", monogram: "LCH", size: 1, cat: "monster", layer: "character", color: "#7c3aed" },
  wolf: { name: "Dire Wolf", monogram: "WLF", size: 2, cat: "monster", layer: "character", color: "#64748b" },
  bandit: { name: "Bandit", monogram: "BND", size: 1, cat: "monster", layer: "character", color: "#b91c1c" },
  mimic: { name: "Mimic", monogram: "MMC", size: 1, cat: "monster", layer: "character", color: "#b45309" },

  // Mounts & Props
  horse: { name: "Warhorse (Mount)", monogram: "HRS", size: 2, cat: "prop", layer: "mount", color: "#78350f" },
  wagon: { name: "Wagon (Mount)", monogram: "WGN", size: 2, cat: "prop", layer: "mount", color: "#92400e" },
  boat: { name: "Rowboat (Mount)", monogram: "BOT", size: 2, cat: "prop", layer: "mount", color: "#0369a1" },
  chest: { name: "Treasure Chest", monogram: "CST", size: 1, cat: "prop", layer: "prop", color: "#eab308" },
  campfire: { name: "Campfire", monogram: "CMP", size: 1, cat: "prop", layer: "prop", color: "#f97316" },
  portal: { name: "Arcane Portal", monogram: "PRT", size: 2, cat: "prop", layer: "attachment", color: "#06b6d4" },
  trap: { name: "Spike Trap", monogram: "TRP", size: 1, cat: "prop", layer: "prop", color: "#dc2626" }
};

// Global Map Engine State
let activeMapRoomId = null;
let activeMapState = null;

let mapCamera = { x: 40, y: 30, zoom: 1.0, gridSize: 48 };
let mapCameraInitialized = false;
let vttCameraInitialized = false;
function resetVttCameraToFit() {
  resetMapCameraToFit();
}

let mapCurrentTool = "select"; // 'select' | 'pan' | 'fog' | 'draw' | 'measure' | 'ping' | 'note'
let mapShowGrid = true;
let mapSnapToGrid = true;

let mapSelectedTokenId = null;
let mapSelectedNoteId = null;
let mapDraggingToken = null;
let mapDragOffset = { x: 0, y: 0 };
let mapDragRiders = []; // Mounted riders that travel with the mount

let mapIsRotating = false;
let mapRotateCenter = { x: 0, y: 0 };
let mapIsResizing = false;
let mapResizeStartSize = 1;

let mapIsPanning = false;
let mapPanStart = { x: 0, y: 0 };
let mapSpacePressed = false;

// Drawing & Shape Tool State
let mapDrawShape = "brush"; // 'brush' | 'line' | 'rect' | 'circle' | 'cone' | 'erase'
let mapDrawColor = "#d4af37";
let mapDrawFill = true;
let mapDrawWidth = 4;
let mapActiveDrawStroke = null;

// Fog of War State
let mapFogShape = "rect"; // 'rect' | 'poly' | 'brush'
let mapFogMode = "reveal"; // 'reveal' | 'hide'
let mapActiveFogDraft = null;
let mapPolyPoints = [];
let mapFogOffscreen = null;

// Measurement State
let mapMeasureRule = "chebyshev"; // 'chebyshev' | 'alternating' | 'euclidean' | 'manhattan'
let mapActiveMeasure = null; // { x1, y1, x2, y2 }

// Pings & Animations
let mapPings = []; // [{ x, y, color, startTime }]
let mapAnimFrameId = null;
let mapImageCache = {};
const MAX_MAP_IMAGE_CACHE = 40;
let mapAutosaveTimer = null;
let mapFirestoreUnsubscribe = null;

function clearMapImageCache() {
  mapImageCache = {};
}

function getOrLoadMapImage(src) {
  if (!src) return null;
  const cached = mapImageCache[src];
  if (cached) {
    return cached.complete && cached.naturalWidth > 0 ? cached : null;
  }

  const keys = Object.keys(mapImageCache);
  if (keys.length >= MAX_MAP_IMAGE_CACHE) {
    delete mapImageCache[keys[0]];
  }

  const img = new Image();
  img.onload = () => resizeAndRenderOwlbearCanvas();
  img.onerror = () => {
    if (mapImageCache[src] === img) delete mapImageCache[src];
  };
  img.src = src;
  mapImageCache[src] = img;
  return null;
}

// Player Color (Used for pointer ping, ruler & notes)
let mapPlayerColor = localStorage.getItem(MAP_PLAYER_COLOR_KEY) || "#d4af37";

// Token Drawer Filter & Search State
let mapTokenCatFilter = "all";
let mapTokenSearchQuery = "";

// Safe no-op for legacy vitals HUD call
function updateOwlbearVitalsHUD() {}

/* --------------------------------------------------------------------------
   STORAGE & PERSISTENCE HELPERS (AUTOSAVE)
   -------------------------------------------------------------------------- */

function getSavedMapsRegistry() {
  try {
    const raw = localStorage.getItem(MAP_REGISTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn("Could not load map registry:", e);
  }

  // Seed default starter map
  const defaultMap = {
    id: "MAP-7B42",
    name: "Woodland Ambush Road",
    scene: "forest_ambush",
    thumbnail: "",
    createdAt: Date.now() - 3600000,
    updatedAt: Date.now() - 3600000,
    tokenCount: 3
  };
  const list = [defaultMap];
  saveSavedMapsRegistry(list);

  // Seed default map state
  if (!localStorage.getItem(MAP_STATE_PREFIX + "MAP-7B42")) {
    const defaultState = createDefaultMapState("MAP-7B42", "Woodland Ambush Road", "forest_ambush");
    defaultState.tokens = [
      { id: "tok_knight", name: "Sir Valerie", monogram: "VAL", x: 10, y: 8, size: 1, layer: "character", color: "#3b82f6", rotation: 0, rings: ["#3b82f6"], conditions: [] },
      { id: "tok_wizard", name: "Ignis the Red", monogram: "IGN", x: 9, y: 9, size: 1, layer: "character", color: "#8b5cf6", rotation: 0, rings: ["#ef4444"], conditions: ["concentration"] },
      { id: "tok_goblin", name: "Goblin Scout", monogram: "GOB", x: 15, y: 7, size: 1, layer: "character", color: "#16a34a", rotation: 0, rings: ["#eab308"], conditions: [] }
    ];
    saveMapRoomState("MAP-7B42", defaultState);
  }
  return list;
}

function saveSavedMapsRegistry(list) {
  try {
    localStorage.setItem(MAP_REGISTRY_KEY, JSON.stringify(list || []));
  } catch (e) {
    console.warn("Failed saving map registry:", e);
  }
}

function createDefaultMapState(roomId, name, scene) {
  const meta = MAP_SCENE_CATALOG[scene] || MAP_SCENE_CATALOG.forest_ambush;
  return {
    id: roomId,
    name: name || meta.title,
    scene: scene || "forest_ambush",
    customMapUrl: null,
    gridCols: meta.cols,
    gridRows: meta.rows,
    gridColor: "gold",
    gridScale: 5,
    gridUnit: "ft",
    fogEnabled: false,
    fogPreviewDm: true,
    fogShapes: [],
    tokens: [],
    drawings: [],
    notes: [],
    initiative: [],
    activeInitIndex: 0,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

function getMapRoomState(roomId) {
  try {
    const raw = localStorage.getItem(MAP_STATE_PREFIX + roomId);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn("Could not parse map state for", roomId, e);
  }
  return null;
}

function saveMapRoomState(roomId, state) {
  try {
    localStorage.setItem(MAP_STATE_PREFIX + roomId, JSON.stringify(state));
  } catch (e) {
    console.warn("Could not save map state for", roomId, e);
  }
}

function deleteSavedMap(roomId) {
  let list = getSavedMapsRegistry();
  list = list.filter(m => m.id !== roomId);
  saveSavedMapsRegistry(list);
  try {
    localStorage.removeItem(MAP_STATE_PREFIX + roomId);
  } catch (e) {}

  if (activeMapRoomId === roomId) {
    showMapLobbyView();
  } else {
    clearMapImageCache();
    renderSavedMapsGrid();
  }
  showStatus(`Map ${roomId} deleted.`);
}

function generateMapThumbnail() {
  const canvas = document.getElementById("owlbearMapCanvas");
  if (!canvas || !canvas.width || !canvas.height) return "";
  try {
    const thumb = document.createElement("canvas");
    thumb.width = 280;
    thumb.height = 175;
    const tCtx = thumb.getContext("2d");
    if (!tCtx) return "";
    tCtx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
    return thumb.toDataURL("image/jpeg", 0.6);
  } catch (e) {
    return "";
  }
}

function triggerMapAutosave(immediate = false) {
  if (!activeMapRoomId || !activeMapState) return;

  const performSave = () => {
    activeMapState.updatedAt = Date.now();
    saveMapRoomState(activeMapRoomId, activeMapState);

    // Update registry entry
    const registry = getSavedMapsRegistry();
    let entry = registry.find(m => m.id === activeMapRoomId);
    const thumb = generateMapThumbnail();

    if (entry) {
      entry.name = activeMapState.name;
      entry.scene = activeMapState.scene;
      entry.tokenCount = (activeMapState.tokens || []).length;
      entry.updatedAt = activeMapState.updatedAt;
      if (thumb) entry.thumbnail = thumb;
    } else {
      registry.unshift({
        id: activeMapRoomId,
        name: activeMapState.name,
        scene: activeMapState.scene,
        thumbnail: thumb,
        createdAt: activeMapState.createdAt || Date.now(),
        updatedAt: activeMapState.updatedAt,
        tokenCount: (activeMapState.tokens || []).length
      });
    }
    saveSavedMapsRegistry(registry);

    // Flash autosave indicator
    const ind = document.getElementById("mapAutosaveIndicator");
    if (ind) {
      ind.textContent = "Autosaved";
      ind.style.opacity = "1";
    }

    // Cloud sync to Firestore if db is active
    if (db && typeof db.collection === "function") {
      try {
        db.collection("codex_maps").doc(activeMapRoomId).set({
          ...activeMapState,
          creatorUid: activeMapState.creatorUid || (currentUser ? currentUser.uid : "local"),
          campaignRoom: activeDMRoomCode || connectedCampaignRoom || "",
          lastSavedBy: currentUser ? currentUser.uid : "local",
          cloudUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch(() => {});
      } catch (err) {}
    }
  };

  if (immediate) {
    if (mapAutosaveTimer) clearTimeout(mapAutosaveTimer);
    performSave();
  } else {
    if (mapAutosaveTimer) clearTimeout(mapAutosaveTimer);
    const ind = document.getElementById("mapAutosaveIndicator");
    if (ind) ind.textContent = "Saving...";
    mapAutosaveTimer = setTimeout(performSave, 350);
  }
}

function formatMapRelativeTime(ts) {
  if (!ts) return "Just now";
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/* --------------------------------------------------------------------------
   VIEW 1: MAP LOBBY CONTROLLER
   -------------------------------------------------------------------------- */

function showMapLobbyView() {
  const lobby = document.getElementById("mapLobbyView");
  const tabletop = document.getElementById("mapTabletopView");
  if (lobby) lobby.style.display = "flex";
  if (tabletop) tabletop.style.display = "none";

  // Hide action drawers
  document.getElementById("mapCreateActionDrawer")?.style.setProperty("display", "none");
  document.getElementById("mapJoinActionDrawer")?.style.setProperty("display", "none");

  // Close all popovers and drawers
  closeAllMapPopovers();
  closeMapDrawer();
  clearMapImageCache();

  activeMapRoomId = null;
  renderSavedMapsGrid();
}

function renderSavedMapsGrid() {
  const grid = document.getElementById("mapSavedCardsGrid");
  const section = document.getElementById("mapSavedRoomsSection");
  if (!grid || !section) return;

  const registry = getSavedMapsRegistry();
  if (!registry || registry.length === 0) {
    section.style.display = "none";
    grid.innerHTML = "";
    return;
  }

  section.style.display = "block";
  grid.innerHTML = "";

  registry.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  registry.forEach(mapItem => {
    const card = document.createElement("div");
    card.className = "map-saved-room-card";
    card.dataset.roomId = mapItem.id;

    const sceneMeta = MAP_SCENE_CATALOG[mapItem.scene] || MAP_SCENE_CATALOG.forest_ambush;
    const thumbHtml = mapItem.thumbnail
      ? `<img src="${mapItem.thumbnail}" alt="${escapeHtml(mapItem.name)}" class="map-card-thumb-img" />`
      : `<div class="map-card-fallback-thumb"><span>${sceneMeta.title}</span></div>`;

    card.innerHTML = `
      <div class="map-saved-card-thumb">
        ${thumbHtml}
        <span class="map-card-scene-pill">${sceneMeta.title}</span>
        <button type="button" class="map-card-del-btn" title="Delete Map" data-del-id="${mapItem.id}">&times;</button>
      </div>
      <div class="map-saved-card-body">
        <div class="map-saved-card-header">
          <strong class="map-saved-card-title">${escapeHtml(mapItem.name || "Untitled Map")}</strong>
          <span class="map-card-code-pill">${mapItem.id}</span>
        </div>
        <div class="map-saved-card-meta">
          <span>${formatMapRelativeTime(mapItem.updatedAt)}</span>
          <span>&bull;</span>
          <span>${mapItem.tokenCount || 0} tokens</span>
        </div>
      </div>
    `;

    // Clicking card opens map directly
    card.addEventListener("click", (e) => {
      if (e.target.closest(".map-card-del-btn")) return;
      openMapRoom(mapItem.id);
    });

    // Delete button
    const delBtn = card.querySelector(".map-card-del-btn");
    if (delBtn) {
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openConfirmModal({
          title: "Delete Map",
          message: `Delete map "${mapItem.name || mapItem.id}"? This cannot be undone.`,
          confirmLabel: "Delete Map",
          onConfirm: () => deleteSavedMap(mapItem.id)
        });
      });
    }

    grid.appendChild(card);
  });
}

function initMapLobbyListeners() {
  const openCreateBtn = document.getElementById("mapOpenCreateModalBtn");
  const createDrawer = document.getElementById("mapCreateActionDrawer");
  const openJoinBtn = document.getElementById("mapOpenJoinModalBtn");
  const joinDrawer = document.getElementById("mapJoinActionDrawer");

  if (openCreateBtn && createDrawer) {
    openCreateBtn.addEventListener("click", () => {
      const isClosed = !isElVisible(createDrawer);
      createDrawer.style.display = isClosed ? "block" : "none";
      if (joinDrawer) joinDrawer.style.display = "none";
      if (isClosed) {
        document.getElementById("mapCreateNameInput")?.focus();
      }
    });
  }

  if (openJoinBtn && joinDrawer) {
    openJoinBtn.addEventListener("click", () => {
      const isClosed = !isElVisible(joinDrawer);
      joinDrawer.style.display = isClosed ? "block" : "none";
      if (createDrawer) createDrawer.style.display = "none";
      if (isClosed) {
        document.getElementById("mapJoinCodeInput")?.focus();
      }
    });
  }

  document.getElementById("mapCloseCreateDrawerBtn")?.addEventListener("click", () => {
    if (createDrawer) createDrawer.style.display = "none";
  });

  document.getElementById("mapCloseJoinDrawerBtn")?.addEventListener("click", () => {
    if (joinDrawer) joinDrawer.style.display = "none";
  });

  // Launch New Map confirmation
  document.getElementById("mapConfirmCreateBtn")?.addEventListener("click", () => {
    const nameInput = document.getElementById("mapCreateNameInput");
    const sceneSelect = document.getElementById("mapCreateSceneSelect");
    const scene = sceneSelect ? sceneSelect.value : "forest_ambush";
    const randCode = "MAP-" + Math.random().toString(36).substr(2, 4).toUpperCase();
    const mapName = (nameInput && nameInput.value.trim()) || `Encounter ${randCode.slice(4)}`;

    const newState = createDefaultMapState(randCode, mapName, scene);
    saveMapRoomState(randCode, newState);

    const registry = getSavedMapsRegistry();
    registry.unshift({
      id: randCode,
      name: mapName,
      scene: scene,
      thumbnail: "",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      tokenCount: 0
    });
    saveSavedMapsRegistry(registry);

    openMapRoom(randCode);
  });

  // Connect & Join Map confirmation
  document.getElementById("mapConfirmJoinBtn")?.addEventListener("click", () => {
    const input = document.getElementById("mapJoinCodeInput");
    if (!input || !input.value.trim()) {
      showStatus("Please enter a room code or paste a link.");
      return;
    }
    const raw = input.value.trim();
    let code = raw;

    // Check if URL
    const urlMatch = raw.match(/[?&](?:map|room)=([a-zA-Z0-9_-]+)/i);
    if (urlMatch && urlMatch[1]) {
      code = urlMatch[1];
    } else {
      const obrMatch = raw.match(/\/room\/([a-zA-Z0-9_-]+)/i);
      if (obrMatch && obrMatch[1]) {
        code = obrMatch[1];
      }
    }
    code = code.replace(/[^a-zA-Z0-9_-]/g, "").toUpperCase();
    if (!code.startsWith("MAP-") && !code.startsWith("OBR-")) {
      code = "MAP-" + code;
    }

    let state = getMapRoomState(code);
    if (!state) {
      state = createDefaultMapState(code, `Joined Room ${code.slice(4)}`, "forest_ambush");
      saveMapRoomState(code, state);
    }

    const registry = getSavedMapsRegistry();
    if (!registry.some(m => m.id === code)) {
      registry.unshift({
        id: code,
        name: state.name,
        scene: state.scene,
        thumbnail: "",
        createdAt: Date.now(),
        updatedAt: Date.now(),
        tokenCount: (state.tokens || []).length
      });
      saveSavedMapsRegistry(registry);
    }

    openMapRoom(code);
  });
}

/* --------------------------------------------------------------------------
   VIEW 2: ACTIVE TABLETOP CONTROLLER
   -------------------------------------------------------------------------- */

function openMapRoom(roomId) {
  if (!roomId) return;
  const cleanId = String(roomId).trim().toUpperCase();
  activeMapRoomId = cleanId;
  localStorage.setItem(MAP_LAST_ID_KEY, cleanId);

  // Switch views
  const lobby = document.getElementById("mapLobbyView");
  const tabletop = document.getElementById("mapTabletopView");
  if (lobby) lobby.style.display = "none";
  if (tabletop) tabletop.style.display = "block";

  // Load state or create default
  let state = getMapRoomState(cleanId);
  if (!state) {
    state = createDefaultMapState(cleanId, `Tabletop Map ${cleanId.replace("MAP-", "")}`, "forest_ambush");
    saveMapRoomState(cleanId, state);
  }
  activeMapState = state;

  // Sync HUD
  const titleInput = document.getElementById("mapActiveTitleInput");
  if (titleInput) titleInput.value = state.name;
  if (activeDMRoomCode && typeof linkMapToCampaignRoom === "function") {
    linkMapToCampaignRoom(cleanId, state.name);
  }

  const codeText = document.getElementById("mapActiveRoomCodeText");
  if (codeText) codeText.textContent = cleanId;

  const playerColorInput = document.getElementById("mapPlayerColorPicker");
  if (playerColorInput) playerColorInput.value = mapPlayerColor;

  syncMapUiControlsFromState();
  closeAllMapPopovers();
  closeMapDrawer();

  // Reset camera to fit
  mapCameraInitialized = false;
  requestAnimationFrame(() => {
    resetMapCameraToFit();
    resizeAndRenderOwlbearCanvas();
  });

  if (!mapAnimFrameId) {
    runMapAnimLoop();
  }

  startMapFirestoreSync(cleanId);
}

function syncMapUiControlsFromState() {
  if (!activeMapState) return;
  const colsInput = document.getElementById("vttGridColsInput");
  if (colsInput) colsInput.value = activeMapState.gridCols || 26;
  const rowsInput = document.getElementById("vttGridRowsInput");
  if (rowsInput) rowsInput.value = activeMapState.gridRows || 18;
  const colorSelect = document.getElementById("vttGridColorSelect");
  if (colorSelect) colorSelect.value = activeMapState.gridColor || "gold";
  const scaleInput = document.getElementById("vttGridScaleInput");
  if (scaleInput) scaleInput.value = activeMapState.gridScale || 5;
  const unitInput = document.getElementById("vttGridUnitInput");
  if (unitInput) unitInput.value = activeMapState.gridUnit || "ft";
  const fogCheck = document.getElementById("vttFogEnabledCheckbox");
  if (fogCheck) fogCheck.checked = !!activeMapState.fogEnabled;
  const urlInput = document.getElementById("vttCustomMapUrlInput");
  if (urlInput) urlInput.value = activeMapState.customMapUrl || "";

  // Highlight active scene
  document.querySelectorAll("#vttSceneList .vtt-scene-card").forEach(card => {
    card.classList.toggle("active", card.dataset.scene === activeMapState.scene);
  });

  const dimTag = document.getElementById("vttGridDimTag");
  if (dimTag) dimTag.textContent = `${activeMapState.gridCols || 26}×${activeMapState.gridRows || 18}`;
  const sizeSummary = document.getElementById("vttGridSizeSummary");
  if (sizeSummary) sizeSummary.textContent = `${activeMapState.gridCols || 26} × ${activeMapState.gridRows || 18}`;

  updateMapActiveTokensList();
  renderMapInitiativeList();
  updateMapZoomReadout();
}

function startMapFirestoreSync(roomId) {
  if (!db || typeof db.collection !== "function") return;
  if (mapFirestoreUnsubscribe) {
    mapFirestoreUnsubscribe();
    mapFirestoreUnsubscribe = null;
  }

  try {
    mapFirestoreUnsubscribe = db.collection("codex_maps").doc(roomId).onSnapshot(doc => {
      if (!doc.exists) return;
      const remote = doc.data();
      if (!remote || !activeMapState) return;

      // Only apply if remote is newer and not saved by local user
      if (remote.lastSavedBy && remote.lastSavedBy === (currentUser ? currentUser.uid : "local")) {
        return;
      }
      if (remote.updatedAt && remote.updatedAt > (activeMapState.updatedAt || 0)) {
        activeMapState = { ...activeMapState, ...remote };
        saveMapRoomState(roomId, activeMapState);
        syncMapUiControlsFromState();
        resizeAndRenderOwlbearCanvas();
      }
    }, err => {
      // ignore live sync error if unauthenticated
    });
  } catch (err) {}
}

/* --------------------------------------------------------------------------
   CANVAS RENDERING & PROCEDURAL BATTLEMAP ENGINE
   -------------------------------------------------------------------------- */

function getMapWorldDimensions() {
  const meta = MAP_SCENE_CATALOG[activeMapState?.scene] || MAP_SCENE_CATALOG.forest_ambush;
  const cols = activeMapState?.gridCols || meta.cols;
  const rows = activeMapState?.gridRows || meta.rows;
  return {
    cols: cols,
    rows: rows,
    width: cols * mapCamera.gridSize,
    height: rows * mapCamera.gridSize
  };
}

function resetMapCameraToFit() {
  const canvas = document.getElementById("owlbearMapCanvas");
  if (!canvas) return;
  const parent = canvas.parentElement || canvas;
  const rect = parent.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const world = getMapWorldDimensions();
  const padX = 60;
  const padY = 60;
  const fitZoomX = (rect.width - padX * 2) / world.width;
  const fitZoomY = (rect.height - padY * 2) / world.height;
  const fitZoom = Math.min(fitZoomX, fitZoomY, 1.35);

  mapCamera.zoom = Math.max(0.3, Math.min(3.0, fitZoom));
  mapCamera.x = (rect.width - world.width * mapCamera.zoom) / 2;
  mapCamera.y = (rect.height - world.height * mapCamera.zoom) / 2;
  mapCameraInitialized = true;
  updateMapZoomReadout();
}

function updateMapZoomReadout() {
  const lbl = document.getElementById("vttZoomLabel");
  if (lbl) lbl.textContent = Math.round(mapCamera.zoom * 100) + "%";
  const scale = document.getElementById("vttScaleReadout");
  if (scale && activeMapState) {
    scale.textContent = `1 sq = ${activeMapState.gridScale || 5}${activeMapState.gridUnit || "ft"}`;
  }
  const dimTag = document.getElementById("vttGridDimTag");
  if (dimTag && activeMapState) {
    dimTag.textContent = `${activeMapState.gridCols || 26}×${activeMapState.gridRows || 18}`;
  }
  const sizeSummary = document.getElementById("vttGridSizeSummary");
  if (sizeSummary && activeMapState) {
    sizeSummary.textContent = `${activeMapState.gridCols || 26} × ${activeMapState.gridRows || 18}`;
  }
}

function resizeAndRenderOwlbearCanvas() {
  const canvas = document.getElementById("owlbearMapCanvas");
  if (!canvas) return;
  const parent = canvas.parentElement;
  if (!parent) return;

  const rect = parent.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const dpr = window.devicePixelRatio || 1;
  const targetW = Math.round(rect.width * dpr);
  const targetH = Math.round(rect.height * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
  }

  renderOwlbearCanvas();
}

function renderOwlbearCanvas() {
  const canvas = document.getElementById("owlbearMapCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const W = canvas.width / dpr;
  const H = canvas.height / dpr;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  // Background void
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, W, H);

  if (!activeMapState) {
    ctx.restore();
    return;
  }

  const world = getMapWorldDimensions();

  ctx.save();
  ctx.translate(mapCamera.x, mapCamera.y);
  ctx.scale(mapCamera.zoom, mapCamera.zoom);

  // 1. Scene Background
  drawMapSceneBackground(ctx, activeMapState, world.width, world.height);

  // 2. Grid lines
  if (mapShowGrid) {
    drawMapGrid(ctx, activeMapState, world);
  }

  // 3. Drawings & Shapes
  drawMapDrawings(ctx, activeMapState);

  // 4. Tokens
  drawMapTokens(ctx, activeMapState);

  // 5. Sticky Notes
  drawMapNotes(ctx, activeMapState);

  // 6. Fog of War
  if (activeMapState.fogEnabled) {
    drawMapFog(ctx, activeMapState, world.width, world.height);
  }

  // 7. Measurement Ruler
  if (mapActiveMeasure) {
    drawMapMeasureRuler(ctx, activeMapState, mapActiveMeasure);
  }

  // 8. Laser Pointer Pings
  drawMapPings(ctx);

  ctx.restore();
  ctx.restore();
}

/* --------------------------------------------------------------------------
   PROCEDURAL BATTLEMAP BACKGROUNDS
   -------------------------------------------------------------------------- */

function drawMapSceneBackground(ctx, state, width, height) {
  // If custom map image is provided
  if (state.customMapUrl) {
    const cachedImg = getOrLoadMapImage(state.customMapUrl);
    if (cachedImg) {
      ctx.drawImage(cachedImg, 0, 0, width, height);
      return;
    }
  }

  const scene = state.scene || "forest_ambush";

  if (scene === "forest_ambush") {
    // Lush Woodland with River & Dirt Trail
    ctx.fillStyle = "#1b3320";
    ctx.fillRect(0, 0, width, height);

    // River
    ctx.beginPath();
    ctx.moveTo(width * 0.7, 0);
    ctx.bezierCurveTo(width * 0.65, height * 0.35, width * 0.8, height * 0.65, width * 0.72, height);
    ctx.lineWidth = width * 0.16;
    ctx.strokeStyle = "#1e3a5f";
    ctx.stroke();

    ctx.lineWidth = width * 0.12;
    ctx.strokeStyle = "#2563eb";
    ctx.stroke();

    // Dirt Road
    ctx.beginPath();
    ctx.moveTo(0, height * 0.45);
    ctx.bezierCurveTo(width * 0.35, height * 0.48, width * 0.6, height * 0.52, width, height * 0.5);
    ctx.lineWidth = 64;
    ctx.strokeStyle = "#57422f";
    ctx.stroke();
    ctx.lineWidth = 48;
    ctx.strokeStyle = "#85583b";
    ctx.stroke();

    // Wooden Bridge over river
    ctx.fillStyle = "#452d1a";
    ctx.fillRect(width * 0.68, height * 0.44, 48, 80);
    ctx.fillStyle = "#6d4627";
    ctx.fillRect(width * 0.69, height * 0.45, 46, 78);

    // Natural Boulders
    ctx.fillStyle = "#4b5563";
    ctx.beginPath();
    ctx.ellipse(width * 0.28, height * 0.28, 30, 22, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(width * 0.42, height * 0.72, 38, 28, -0.3, 0, Math.PI * 2);
    ctx.fill();

  } else if (scene === "dungeon_crypt") {
    // Flagstone Stone Dungeon Floor
    ctx.fillStyle = "#1e2229";
    ctx.fillRect(0, 0, width, height);

    // Stone tile slabs
    ctx.strokeStyle = "#11141a";
    ctx.lineWidth = 2;
    const g = mapCamera.gridSize;
    for (let x = 0; x < width; x += g * 2) {
      for (let y = 0; y < height; y += g * 2) {
        ctx.strokeRect(x + 2, y + 2, g * 2 - 4, g * 2 - 4);
      }
    }

    // Carved stone pillars
    const pillars = [
      { x: width * 0.25, y: height * 0.3 },
      { x: width * 0.75, y: height * 0.3 },
      { x: width * 0.25, y: height * 0.7 },
      { x: width * 0.75, y: height * 0.7 }
    ];
    pillars.forEach(p => {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.beginPath();
      ctx.arc(p.x + 4, p.y + 6, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Ritual Rune Circle in center
    ctx.save();
    ctx.strokeStyle = "rgba(168, 85, 247, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

  } else if (scene === "grassland") {
    // Wilderness Grassland
    ctx.fillStyle = "#274e13";
    ctx.fillRect(0, 0, width, height);

    // Subtle natural grass patches
    ctx.fillStyle = "rgba(56, 142, 60, 0.18)";
    for (let i = 0; i < 40; i++) {
      const rx = (Math.sin(i * 12.3) * 0.5 + 0.5) * width;
      const ry = (Math.cos(i * 17.7) * 0.5 + 0.5) * height;
      ctx.beginPath();
      ctx.arc(rx, ry, 25, 0, Math.PI * 2);
      ctx.fill();
    }

  } else if (scene === "tavern_inn") {
    // Warm Oak Tavern Wood Floor
    ctx.fillStyle = "#3d2817";
    ctx.fillRect(0, 0, width, height);

    // Wood planks
    ctx.strokeStyle = "#291a0e";
    ctx.lineWidth = 2;
    const plankH = 24;
    for (let y = 0; y < height; y += plankH) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Bar Counter
    ctx.fillStyle = "#5c3d22";
    ctx.fillRect(40, 40, width - 80, 45);
    ctx.fillStyle = "#784f2c";
    ctx.fillRect(42, 42, width - 84, 41);

    // Tavern Tables
    const tables = [
      { x: width * 0.3, y: height * 0.45, w: 90, h: 60 },
      { x: width * 0.7, y: height * 0.45, w: 90, h: 60 },
      { x: width * 0.5, y: height * 0.75, w: 120, h: 70 }
    ];
    tables.forEach(t => {
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(t.x - t.w / 2 + 4, t.y - t.h / 2 + 4, t.w, t.h);
      ctx.fillStyle = "#4a2e18";
      ctx.fillRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h);
      ctx.strokeStyle = "#6b4424";
      ctx.lineWidth = 3;
      ctx.strokeRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h);
    });

  } else if (scene === "magma_cavern") {
    // Volcanic Magma Lair
    ctx.fillStyle = "#140b08";
    ctx.fillRect(0, 0, width, height);

    // Molten Lava Channels
    ctx.strokeStyle = "#ea580c";
    ctx.lineWidth = 70;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.3);
    ctx.bezierCurveTo(width * 0.4, height * 0.2, width * 0.6, height * 0.8, width, height * 0.7);
    ctx.stroke();

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 40;
    ctx.stroke();

    // Basalt Islands
    ctx.fillStyle = "#271d1a";
    ctx.beginPath();
    ctx.ellipse(width * 0.3, height * 0.65, 90, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(width * 0.7, height * 0.35, 80, 60, 0, 0, Math.PI * 2);
    ctx.fill();

  } else if (scene === "arcane_sanctum") {
    // Astral Void & Arcane Pentagram
    ctx.fillStyle = "#090918";
    ctx.fillRect(0, 0, width, height);

    // Stars
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    for (let i = 0; i < 70; i++) {
      const sx = (Math.sin(i * 31.4) * 0.5 + 0.5) * width;
      const sy = (Math.cos(i * 47.9) * 0.5 + 0.5) * height;
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Magic Circle
    ctx.save();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 100, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 75, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

  } else if (scene === "pirate_galleon") {
    // Ship Deck and Ocean
    ctx.fillStyle = "#0c4a6e";
    ctx.fillRect(0, 0, width, height);

    // Galleon Hull Deck
    ctx.save();
    ctx.fillStyle = "#451a03";
    ctx.beginPath();
    ctx.roundRect(width * 0.12, height * 0.15, width * 0.76, height * 0.7, 40);
    ctx.fill();
    ctx.fillStyle = "#78350f";
    ctx.beginPath();
    ctx.roundRect(width * 0.14, height * 0.17, width * 0.72, height * 0.66, 30);
    ctx.fill();

    // Masts
    ctx.fillStyle = "#292524";
    ctx.beginPath();
    ctx.arc(width * 0.32, height / 2, 16, 0, Math.PI * 2);
    ctx.arc(width * 0.68, height / 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

  } else if (scene === "parchment_mat") {
    // Classic Parchment Battlemat
    ctx.fillStyle = "#e2d2b5";
    ctx.fillRect(0, 0, width, height);

    // Subtle edge vignette
    const vig = ctx.createRadialGradient(width / 2, height / 2, width * 0.2, width / 2, height / 2, width * 0.7);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(80, 50, 20, 0.25)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

  } else {
    // Dark Slate Minimalist
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, width, height);
  }
}

function drawMapGrid(ctx, state, world) {
  const g = mapCamera.gridSize;
  const cols = world.cols;
  const rows = world.rows;

  // 1. Boundless Extended Ambient Grid (Owlbear Concept)
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.055)";
  ctx.lineWidth = 1;

  const canvas = document.getElementById("owlbearMapCanvas");
  const cW = canvas ? (canvas.width / (window.devicePixelRatio || 1)) : 1400;
  const cH = canvas ? (canvas.height / (window.devicePixelRatio || 1)) : 900;

  const viewLeft = -mapCamera.x / mapCamera.zoom;
  const viewTop = -mapCamera.y / mapCamera.zoom;
  const viewRight = (cW - mapCamera.x) / mapCamera.zoom;
  const viewBottom = (cH - mapCamera.y) / mapCamera.zoom;

  const startCol = Math.floor(viewLeft / g) - 2;
  const endCol = Math.ceil(viewRight / g) + 2;
  const startRow = Math.floor(viewTop / g) - 2;
  const endRow = Math.ceil(viewBottom / g) + 2;

  ctx.beginPath();
  for (let c = startCol; c <= endCol; c++) {
    const x = c * g;
    ctx.moveTo(x, startRow * g);
    ctx.lineTo(x, endRow * g);
  }
  for (let r = startRow; r <= endRow; r++) {
    const y = r * g;
    ctx.moveTo(startCol * g, y);
    ctx.lineTo(endCol * g, y);
  }
  ctx.stroke();
  ctx.restore();

  // 2. Primary Battlemap Grid
  let strokeColor = "rgba(212, 175, 55, 0.24)";
  if (state.gridColor === "white") strokeColor = "rgba(255, 255, 255, 0.22)";
  else if (state.gridColor === "dark") strokeColor = "rgba(0, 0, 0, 0.38)";

  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1;

  ctx.beginPath();
  // Vertical lines
  for (let c = 0; c <= cols; c++) {
    const x = c * g;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, world.height);
  }
  // Horizontal lines
  for (let r = 0; r <= rows; r++) {
    const y = r * g;
    ctx.moveTo(0, y);
    ctx.lineTo(world.width, y);
  }
  ctx.stroke();

  // Outer border with subtle glow
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(212, 175, 55, 0.65)";
  ctx.shadowColor = "rgba(212, 175, 55, 0.25)";
  ctx.shadowBlur = 6;
  ctx.strokeRect(0, 0, world.width, world.height);
  ctx.restore();
}

/* --------------------------------------------------------------------------
   DRAWINGS & SHAPES LAYER
   -------------------------------------------------------------------------- */

function drawMapDrawings(ctx, state) {
  const drawings = state.drawings || [];
  drawings.forEach(d => {
    ctx.save();
    ctx.strokeStyle = d.color || "#d4af37";
    ctx.fillStyle = d.color || "#d4af37";
    ctx.lineWidth = d.width || 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (d.type === "brush" && Array.isArray(d.points) && d.points.length > 0) {
      ctx.beginPath();
      d.points.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

    } else if (d.type === "line" && d.p1 && d.p2) {
      ctx.beginPath();
      ctx.moveTo(d.p1.x, d.p1.y);
      ctx.lineTo(d.p2.x, d.p2.y);
      ctx.stroke();

    } else if (d.type === "rect" && d.x !== undefined) {
      if (d.fill) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.restore();
      }
      ctx.strokeRect(d.x, d.y, d.w, d.h);

    } else if (d.type === "circle" && d.cx !== undefined) {
      ctx.beginPath();
      ctx.arc(d.cx, d.cy, d.r, 0, Math.PI * 2);
      if (d.fill) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fill();
        ctx.restore();
      }
      ctx.stroke();

    } else if (d.type === "cone" && d.p1 && d.p2) {
      // Cone from p1 pointing towards p2
      const angle = Math.atan2(d.p2.y - d.p1.y, d.p2.x - d.p1.x);
      const dist = Math.hypot(d.p2.x - d.p1.x, d.p2.y - d.p1.y);
      const halfSpread = Math.PI / 6; // 30 deg cone

      ctx.beginPath();
      ctx.moveTo(d.p1.x, d.p1.y);
      ctx.lineTo(d.p1.x + Math.cos(angle - halfSpread) * dist, d.p1.y + Math.sin(angle - halfSpread) * dist);
      ctx.lineTo(d.p1.x + Math.cos(angle + halfSpread) * dist, d.p1.y + Math.sin(angle + halfSpread) * dist);
      ctx.closePath();
      if (d.fill) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fill();
        ctx.restore();
      }
      ctx.stroke();
    }
    ctx.restore();
  });

  // Active Drawing Stroke Preview
  if (mapActiveDrawStroke) {
    ctx.save();
    ctx.strokeStyle = mapDrawColor;
    ctx.fillStyle = mapDrawColor;
    ctx.lineWidth = mapDrawWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const d = mapActiveDrawStroke;
    if (d.type === "brush" && d.points.length > 0) {
      ctx.beginPath();
      d.points.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    } else if (d.type === "line" && d.p1 && d.p2) {
      ctx.beginPath();
      ctx.moveTo(d.p1.x, d.p1.y);
      ctx.lineTo(d.p2.x, d.p2.y);
      ctx.stroke();
    } else if (d.type === "rect") {
      ctx.strokeRect(d.x, d.y, d.w, d.h);
    } else if (d.type === "circle") {
      ctx.beginPath();
      ctx.arc(d.cx, d.cy, d.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (d.type === "cone" && d.p1 && d.p2) {
      const angle = Math.atan2(d.p2.y - d.p1.y, d.p2.x - d.p1.x);
      const dist = Math.hypot(d.p2.x - d.p1.x, d.p2.y - d.p1.y);
      const halfSpread = Math.PI / 6;
      ctx.beginPath();
      ctx.moveTo(d.p1.x, d.p1.y);
      ctx.lineTo(d.p1.x + Math.cos(angle - halfSpread) * dist, d.p1.y + Math.sin(angle - halfSpread) * dist);
      ctx.lineTo(d.p1.x + Math.cos(angle + halfSpread) * dist, d.p1.y + Math.sin(angle + halfSpread) * dist);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }
}

/* --------------------------------------------------------------------------
   TOKENS LAYER (OWLBEAR STATUS RINGS & MOUNT ATTACHMENTS)
   -------------------------------------------------------------------------- */

function getTokenWorldBounds(token) {
  const g = mapCamera.gridSize;
  const size = (token.size || 1) * g;
  const half = size / 2;
  const wx = token.x * g;
  const wy = token.y * g;
  return {
    left: wx - half,
    top: wy - half,
    right: wx + half,
    bottom: wy + half,
    width: size,
    height: size,
    cx: wx,
    cy: wy
  };
}

function isPointInsideToken(wx, wy, token) {
  const b = getTokenWorldBounds(token);
  const r = b.width / 2;
  const dist = Math.hypot(wx - b.cx, wy - b.cy);
  return dist <= r * 1.08;
}

// Owlbear Concept: When a mount moves, its riders move along!
function getRidersOnMount(mountToken) {
  if (!activeMapState || !mountToken || mountToken.layer !== "mount") return [];
  const mb = getTokenWorldBounds(mountToken);
  return (activeMapState.tokens || []).filter(tok => {
    if (tok.id === mountToken.id || tok.layer === "mount" || tok.layer === "prop") return false;
    const tb = getTokenWorldBounds(tok);
    return (tb.cx >= mb.left && tb.cx <= mb.right && tb.cy >= mb.top && tb.cy <= mb.bottom);
  });
}

function drawMapTokens(ctx, state) {
  const tokens = state.tokens || [];
  if (tokens.length === 0) return;

  // Layer order: prop -> mount -> character -> attachment
  const layerOrder = { prop: 0, mount: 1, character: 2, attachment: 3 };
  const sorted = [...tokens].sort((a, b) => {
    const la = layerOrder[a.layer || "character"] || 2;
    const lb = layerOrder[b.layer || "character"] || 2;
    return la - lb;
  });

  const g = mapCamera.gridSize;

  sorted.forEach(token => {
    const size = (token.size || 1) * g;
    const radius = size / 2;
    const cx = token.x * g;
    const cy = token.y * g;

    ctx.save();
    ctx.translate(cx, cy);

    if (token.rotation) {
      ctx.rotate(token.rotation);
    }

    if (token.isHidden) {
      ctx.globalAlpha = 0.45;
    }

    // Shadow
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;

    // Token Body Circle
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = token.color || "#3b82f6";
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Custom Token Image or Icon
    if (token.img) {
      const cachedImg = getOrLoadMapImage(token.img);
      if (cachedImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, radius - 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(cachedImg, -radius, -radius, size, size);
        ctx.restore();
      }
    } else {
      // Draw Crisp Monogram Badge (No Emojis)
      const monoText = (token.monogram || token.name?.slice(0, 3) || "TOK").toUpperCase();
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${Math.round(size * 0.36)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(monoText, 0, 1);
    }

    // Inner bevel border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 1, 0, Math.PI * 2);
    ctx.stroke();

    // Status & Condition Rings
    drawTokenStatusRings(ctx, token, radius);

    // Locked badge
    if (token.isLocked) {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(radius * 0.65, -radius * 0.65, 8, 0, Math.PI * 2);
      ctx.fill();
      const lx = radius * 0.65;
      const ly = -radius * 0.65;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(lx, ly - 2, 2.8, Math.PI, 0);
      ctx.stroke();
      ctx.fillRect(lx - 4, ly - 1, 8, 6);
    }

    // Selection ring & controls
    if (mapSelectedTokenId === token.id) {
      drawTokenSelectionControls(ctx, token, radius);
    }

    // Token label underneath
    ctx.restore();

    // Render name label unrotated
    drawTokenNameLabel(ctx, token, cx, cy, radius);
  });
}

function drawTokenStatusRings(ctx, token, radius) {
  const condRings = (token.conditions || []).map(c => {
    const meta = MAP_CONDITIONS[c];
    return {
      type: "condition",
      key: c,
      color: meta ? meta.color : "#d4af37",
      label: meta ? meta.label.toUpperCase() : c.toUpperCase(),
      abbr: meta ? meta.abbr : c.slice(0, 3).toUpperCase()
    };
  });
  const customRings = (token.rings || []).map(r => ({
    type: "color",
    color: r,
    label: "",
    abbr: ""
  }));
  const allRings = [...condRings, ...customRings];
  if (allRings.length === 0) return;

  const hasCondition = allRings.some(r => r.type === "condition" && r.label);
  const ringWidth = hasCondition
    ? Math.max(9, Math.min(14, radius * 0.26))
    : Math.max(4, Math.min(6, radius * 0.16));
  const ringRadius = radius + ringWidth / 2 + 2;

  ctx.save();

  if (allRings.length === 1) {
    const item = allRings[0];
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.strokeStyle = item.color;
    ctx.lineWidth = ringWidth;
    ctx.shadowColor = item.color;
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (item.type === "condition" && item.label) {
      // Condition name stretches along the top arc of the ring
      const startAngle = -Math.PI * 0.82;
      const endAngle = -Math.PI * 0.18;
      drawCurvedRingText(ctx, item.label, ringRadius, startAngle, endAngle);
    }
  } else {
    // Segmented glowing arcs around the token perimeter
    const segAngle = (Math.PI * 2) / allRings.length;
    // Align base angle so the first segment is centered at the top (12 o'clock)
    const baseAngle = -Math.PI / 2 - segAngle / 2;
    const gap = 0.08;

    allRings.forEach((item, idx) => {
      const startAngle = baseAngle + idx * segAngle + gap;
      const endAngle = baseAngle + (idx + 1) * segAngle - gap;

      ctx.beginPath();
      ctx.arc(0, 0, ringRadius, startAngle, endAngle);
      ctx.strokeStyle = item.color;
      ctx.lineWidth = ringWidth;
      ctx.shadowColor = item.color;
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (item.type === "condition" && item.label) {
        drawCurvedRingText(ctx, item.label, ringRadius, startAngle, endAngle);
      }
    });
  }

  ctx.restore();
}

function drawCurvedRingText(ctx, text, ringRadius, startAngle, endAngle) {
  if (!text || typeof text !== "string") return;
  const chars = text.split("");
  const n = chars.length;
  if (n === 0) return;

  // Normalize arcSpan to (0, 2PI]
  let arcSpan = endAngle - startAngle;
  while (arcSpan <= 0) arcSpan += Math.PI * 2;
  while (arcSpan > Math.PI * 2) arcSpan -= Math.PI * 2;
  const midAngle = startAngle + arcSpan / 2;

  // In canvas coordinates, angles with sin(midAngle) >= 0.05 are in the bottom half.
  // In the bottom half, we reverse the character placement direction so the word reads left-to-right!
  const isBottom = Math.sin(midAngle) >= 0.05;

  const pad = Math.min(0.24, arcSpan * 0.12);
  const usableSpan = Math.max(0.1, arcSpan - pad * 2);
  const step = n > 1 ? usableSpan / (n - 1) : 0;

  ctx.save();
  const fontSize = Math.max(7.5, Math.min(10.5, ringRadius * 0.22));
  ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let i = 0; i < n; i++) {
    const ch = chars[i];
    let charAngle, rot;

    if (!isBottom) {
      // Top half: left-to-right is clockwise (increasing angle)
      charAngle = (startAngle + pad) + i * step;
      rot = charAngle + Math.PI / 2;
    } else {
      // Bottom half: left-to-right is counter-clockwise (decreasing angle, from left near PI towards right near 0)
      charAngle = (endAngle - pad) - i * step;
      rot = charAngle - Math.PI / 2;
    }

    const cx = Math.cos(charAngle) * ringRadius;
    const cy = Math.sin(charAngle) * ringRadius;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Dark stroke outline for 100% legibility on any bright or dark ring color
    ctx.strokeStyle = "rgba(0, 0, 0, 0.92)";
    ctx.lineWidth = 2.4;
    ctx.lineJoin = "round";
    ctx.strokeText(ch, 0, 0);

    // Crisp white fill
    ctx.fillStyle = "#ffffff";
    ctx.fillText(ch, 0, 0);

    ctx.restore();
  }

  ctx.restore();
}

function drawTokenSelectionControls(ctx, token, radius) {
  ctx.save();
  // Pulsing gold selection circle
  ctx.beginPath();
  ctx.arc(0, 0, radius + 8, 0, Math.PI * 2);
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.shadowColor = "rgba(212, 175, 55, 0.7)";
  ctx.shadowBlur = 8;
  ctx.stroke();
  ctx.setLineDash([]);

  // Top Rotation Knob
  const knobDist = radius + 22;
  ctx.beginPath();
  ctx.moveTo(0, -radius - 8);
  ctx.lineTo(0, -knobDist);
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -knobDist, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#38bdf8";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.shadowColor = "#38bdf8";
  ctx.shadowBlur = 6;
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawTokenNameLabel(ctx, token, cx, cy, radius) {
  if (!token.name) return;
  ctx.save();
  ctx.font = "bold 10px sans-serif";
  const metrics = ctx.measureText(token.name);
  const textW = metrics.width;
  const pillW = textW + 14;
  const pillH = 16;
  const pillY = cy + radius + 6;

  // Glassmorphic pill badge
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.beginPath();
  ctx.roundRect(cx - pillW / 2, pillY, pillW, pillH, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(212, 175, 55, 0.4)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(token.name, cx, pillY + pillH / 2);
  ctx.restore();
}

/* --------------------------------------------------------------------------
   STICKY NOTES LAYER
   -------------------------------------------------------------------------- */

function drawMapNotes(ctx, state) {
  const notes = state.notes || [];
  const g = mapCamera.gridSize;

  notes.forEach(note => {
    const wx = note.x * g;
    const wy = note.y * g;
    const w = g * 1.8;
    const h = g * 1.4;

    ctx.save();
    ctx.translate(wx, wy);

    // Note shadow
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;

    // Colored Note paper
    ctx.fillStyle = note.color || "#fef08a";
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = "transparent";

    // Red pin
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(w / 2, 4, 3, 0, Math.PI * 2);
    ctx.fill();

    // Text snippet
    ctx.fillStyle = note.color === "#1e293b" ? "#f8fafc" : "#1e293b";
    ctx.font = "bold 9px sans-serif";
    const lines = (note.text || "Note").split("\n").slice(0, 3);
    lines.forEach((line, idx) => {
      ctx.fillText(line.slice(0, 15), 6, 17 + idx * 11);
    });

    if (mapSelectedNoteId === note.id) {
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 2;
      ctx.strokeRect(-2, -2, w + 4, h + 4);
    }

    ctx.restore();
  });
}

/* --------------------------------------------------------------------------
   FOG OF WAR LAYER
   -------------------------------------------------------------------------- */

function drawMapFog(ctx, state, mapW, mapH) {
  if (!state.fogEnabled) return;

  if (!mapFogOffscreen) {
    mapFogOffscreen = document.createElement("canvas");
  }
  if (mapFogOffscreen.width !== mapW || mapFogOffscreen.height !== mapH) {
    mapFogOffscreen.width = mapW;
    mapFogOffscreen.height = mapH;
  }
  const fCtx = mapFogOffscreen.getContext("2d");
  if (!fCtx) return;

  fCtx.clearRect(0, 0, mapW, mapH);

  // Fog opacity: DM see-through preview vs solid black
  const fogAlpha = state.fogPreviewDm ? 0.48 : 0.98;
  fCtx.fillStyle = `rgba(10, 14, 23, ${fogAlpha})`;
  fCtx.fillRect(0, 0, mapW, mapH);

  const shapes = state.fogShapes || [];
  shapes.forEach(shape => {
    fCtx.save();
    if (shape.mode === "reveal") {
      fCtx.globalCompositeOperation = "destination-out";
      fCtx.fillStyle = "rgba(0,0,0,1)";
      fCtx.strokeStyle = "rgba(0,0,0,1)";
    } else {
      fCtx.globalCompositeOperation = "source-over";
      fCtx.fillStyle = `rgba(10, 14, 23, ${fogAlpha})`;
      fCtx.strokeStyle = `rgba(10, 14, 23, ${fogAlpha})`;
    }

    if (shape.type === "rect") {
      fCtx.fillRect(shape.x, shape.y, shape.w, shape.h);
    } else if (shape.type === "poly" && Array.isArray(shape.points) && shape.points.length > 2) {
      fCtx.beginPath();
      fCtx.moveTo(shape.points[0].x, shape.points[0].y);
      for (let i = 1; i < shape.points.length; i++) {
        fCtx.lineTo(shape.points[i].x, shape.points[i].y);
      }
      fCtx.closePath();
      fCtx.fill();
    } else if (shape.type === "brush" && Array.isArray(shape.points)) {
      fCtx.lineCap = "round";
      fCtx.lineJoin = "round";
      fCtx.lineWidth = (shape.radius || 24) * 2;
      fCtx.beginPath();
      shape.points.forEach((pt, i) => {
        if (i === 0) fCtx.moveTo(pt.x, pt.y);
        else fCtx.lineTo(pt.x, pt.y);
      });
      fCtx.stroke();
    }
    fCtx.restore();
  });

  ctx.drawImage(mapFogOffscreen, 0, 0);

  // Live Fog Draft Outline
  if (mapActiveFogDraft) {
    ctx.save();
    ctx.strokeStyle = mapActiveFogDraft.mode === "reveal" ? "#22c55e" : "#ef4444";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);

    if (mapActiveFogDraft.type === "rect") {
      ctx.strokeRect(mapActiveFogDraft.x, mapActiveFogDraft.y, mapActiveFogDraft.w, mapActiveFogDraft.h);
    } else if (mapActiveFogDraft.type === "poly" && mapPolyPoints.length > 0) {
      ctx.beginPath();
      mapPolyPoints.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    }
    ctx.restore();
  }
}

/* --------------------------------------------------------------------------
   MEASUREMENT / RULER LAYER
   -------------------------------------------------------------------------- */

function calculateMapDistance(p1, p2, rule, scale) {
  const g = mapCamera.gridSize;
  const dx = Math.abs(p2.x - p1.x) / g;
  const dy = Math.abs(p2.y - p1.y) / g;
  const s = Number(scale) || 5;

  if (rule === "alternating") {
    const diag = Math.min(dx, dy);
    const straight = Math.max(dx, dy) - diag;
    const diagDist = Math.floor(diag / 2) * 15 + (diag % 2) * 5;
    return Math.round((diagDist + straight * 5) * (s / 5) * 10) / 10;
  } else if (rule === "euclidean") {
    return Math.round(Math.hypot(dx, dy) * s * 10) / 10;
  } else if (rule === "manhattan") {
    return Math.round((dx + dy) * s * 10) / 10;
  } else {
    // Chebyshev (Standard 5e max axis)
    return Math.round(Math.max(dx, dy) * s * 10) / 10;
  }
}

function drawMapMeasureRuler(ctx, state, measure) {
  const p1 = measure.p1;
  const p2 = measure.p2;
  const dist = calculateMapDistance(p1, p2, mapMeasureRule, state.gridScale || 5);
  const unit = state.gridUnit || "ft";

  ctx.save();
  // Ruler line
  ctx.strokeStyle = mapPlayerColor || "#d4af37";
  ctx.lineWidth = 3;
  ctx.shadowColor = mapPlayerColor || "#d4af37";
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // Endpoint circles
  ctx.fillStyle = mapPlayerColor || "#d4af37";
  ctx.beginPath();
  ctx.arc(p1.x, p1.y, 5, 0, Math.PI * 2);
  ctx.arc(p2.x, p2.y, 5, 0, Math.PI * 2);
  ctx.fill();

  // Distance Callout Pill
  const midX = (p1.x + p2.x) / 2;
  const midY = (p1.y + p2.y) / 2;
  const text = `${dist} ${unit}`;

  ctx.font = "bold 12px sans-serif";
  const pillW = ctx.measureText(text).width + 16;
  const pillH = 22;

  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 6;
  ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
  ctx.beginPath();
  ctx.roundRect(midX - pillW / 2, midY - pillH / 2, pillW, pillH, 11);
  ctx.fill();

  ctx.strokeStyle = mapPlayerColor || "#d4af37";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, midX, midY);

  ctx.restore();
}

/* --------------------------------------------------------------------------
   LASER POINTER PINGS LAYER
   -------------------------------------------------------------------------- */

function drawMapPings(ctx) {
  const now = Date.now();
  mapPings = mapPings.filter(p => now - p.startTime < 2500);

  mapPings.forEach(p => {
    const age = now - p.startTime;
    const progress = age / 2500;
    const maxR = 40;
    const r = progress * maxR;
    const alpha = (1 - progress) * 0.9;

    ctx.save();
    ctx.strokeStyle = p.color || "#ef4444";
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = alpha;
    ctx.shadowColor = p.color || "#ef4444";
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = p.color || "#ef4444";
    ctx.fill();

    ctx.restore();
  });
}

function runMapAnimLoop() {
  renderOwlbearCanvas();
  mapAnimFrameId = requestAnimationFrame(runMapAnimLoop);
}

/* --------------------------------------------------------------------------
   POINTER & INTERACTION LISTENERS (DESKTOP & MOBILE TOUCH)
   -------------------------------------------------------------------------- */

function getMapCanvasPointer(e) {
  const canvas = document.getElementById("owlbearMapCanvas");
  if (!canvas) return { screenX: 0, screenY: 0, worldX: 0, worldY: 0, gridX: 0, gridY: 0 };
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  const screenX = clientX - rect.left;
  const screenY = clientY - rect.top;
  const worldX = (screenX - mapCamera.x) / mapCamera.zoom;
  const worldY = (screenY - mapCamera.y) / mapCamera.zoom;
  const gridX = worldX / mapCamera.gridSize;
  const gridY = worldY / mapCamera.gridSize;
  return { screenX, screenY, worldX, worldY, gridX, gridY };
}

function initMapCanvasInteractionListeners() {
  const canvas = document.getElementById("owlbearMapCanvas");
  if (!canvas) return;

  // Wheel Zoom centered at cursor
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const ptr = getMapCanvasPointer(e);
    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
    const newZoom = Math.max(0.25, Math.min(3.5, mapCamera.zoom * zoomFactor));

    mapCamera.x = ptr.screenX - (ptr.screenX - mapCamera.x) * (newZoom / mapCamera.zoom);
    mapCamera.y = ptr.screenY - (ptr.screenY - mapCamera.y) * (newZoom / mapCamera.zoom);
    mapCamera.zoom = newZoom;

    updateMapZoomReadout();
    resizeAndRenderOwlbearCanvas();
  }, { passive: false });

  // Pointer Down
  const onPointerDown = (e) => {
    const ptr = getMapCanvasPointer(e);

    // Pan with Space or Middle Click
    if (mapSpacePressed || e.button === 1 || mapCurrentTool === "pan") {
      mapIsPanning = true;
      mapPanStart = { x: ptr.screenX - mapCamera.x, y: ptr.screenY - mapCamera.y };
      return;
    }

    if (mapCurrentTool === "select") {
      // Check if clicked rotation knob on currently selected token
      if (mapSelectedTokenId && activeMapState) {
        const selTok = (activeMapState.tokens || []).find(t => t.id === mapSelectedTokenId);
        if (selTok) {
          const b = getTokenWorldBounds(selTok);
          const knobDist = (b.width / 2) + 22;
          const rot = selTok.rotation || 0;
          const kx = b.cx + Math.sin(rot) * knobDist;
          const ky = b.cy - Math.cos(rot) * knobDist;
          if (Math.hypot(ptr.worldX - kx, ptr.worldY - ky) <= 12) {
            mapIsRotating = true;
            mapRotateCenter = { x: b.cx, y: b.cy };
            return;
          }
        }
      }

      // Check hit token
      if (activeMapState) {
        const tokens = activeMapState.tokens || [];
        // Hit-test in reverse render order (top tokens first)
        const hitToken = [...tokens].reverse().find(tok => isPointInsideToken(ptr.worldX, ptr.worldY, tok));

        if (hitToken) {
          selectMapToken(hitToken.id, ptr);
          if (!hitToken.isLocked) {
            mapDraggingToken = hitToken;
            const g = mapCamera.gridSize;
            mapDragOffset = { x: (hitToken.x * g) - ptr.worldX, y: (hitToken.y * g) - ptr.worldY };
            mapDragStartPos = { x: hitToken.x, y: hitToken.y };

            // Owlbear Mount Attachment: Find any characters riding this mount
            if (hitToken.layer === "mount") {
              mapDragRiders = getRidersOnMount(hitToken).map(r => ({
                token: r,
                startPos: { x: r.x, y: r.y }
              }));
            } else {
              mapDragRiders = [];
            }
          }
          return;
        }
      }

      // Check hit note
      if (activeMapState) {
        const notes = activeMapState.notes || [];
        const g = mapCamera.gridSize;
        const hitNote = notes.find(n => {
          const nx = n.x * g;
          const ny = n.y * g;
          return ptr.worldX >= nx && ptr.worldX <= nx + g * 1.8 && ptr.worldY >= ny && ptr.worldY <= ny + g * 1.4;
        });

        if (hitNote) {
          selectMapNote(hitNote.id, ptr);
          return;
        }
      }

      // Clicked empty ground: deselect all
      deselectAllMapObjects();
      // Start drag pan on empty space
      mapIsPanning = true;
      mapPanStart = { x: ptr.screenX - mapCamera.x, y: ptr.screenY - mapCamera.y };

    } else if (mapCurrentTool === "draw") {
      if (mapDrawShape === "erase") {
        eraseDrawingsNear(ptr.worldX, ptr.worldY);
      } else if (mapDrawShape === "brush") {
        mapActiveDrawStroke = {
          type: "brush",
          points: [{ x: ptr.worldX, y: ptr.worldY }],
          color: mapDrawColor,
          width: mapDrawWidth
        };
      } else if (mapDrawShape === "line") {
        mapActiveDrawStroke = {
          type: "line",
          p1: { x: ptr.worldX, y: ptr.worldY },
          p2: { x: ptr.worldX, y: ptr.worldY },
          color: mapDrawColor,
          width: mapDrawWidth
        };
      } else if (mapDrawShape === "rect") {
        mapActiveDrawStroke = {
          type: "rect",
          startX: ptr.worldX,
          startY: ptr.worldY,
          x: ptr.worldX,
          y: ptr.worldY,
          w: 0,
          h: 0,
          color: mapDrawColor,
          width: mapDrawWidth,
          fill: mapDrawFill
        };
      } else if (mapDrawShape === "circle") {
        mapActiveDrawStroke = {
          type: "circle",
          cx: ptr.worldX,
          cy: ptr.worldY,
          r: 0,
          color: mapDrawColor,
          width: mapDrawWidth,
          fill: mapDrawFill
        };
      } else if (mapDrawShape === "cone") {
        mapActiveDrawStroke = {
          type: "cone",
          p1: { x: ptr.worldX, y: ptr.worldY },
          p2: { x: ptr.worldX, y: ptr.worldY },
          color: mapDrawColor,
          width: mapDrawWidth,
          fill: mapDrawFill
        };
      }

    } else if (mapCurrentTool === "measure") {
      mapActiveMeasure = {
        p1: { x: ptr.worldX, y: ptr.worldY },
        p2: { x: ptr.worldX, y: ptr.worldY }
      };

    } else if (mapCurrentTool === "fog") {
      if (mapFogShape === "rect") {
        mapActiveFogDraft = {
          type: "rect",
          startX: ptr.worldX,
          startY: ptr.worldY,
          x: ptr.worldX,
          y: ptr.worldY,
          w: 0,
          h: 0,
          mode: mapFogMode
        };
      } else if (mapFogShape === "poly") {
        mapPolyPoints.push({ x: ptr.worldX, y: ptr.worldY });
        mapActiveFogDraft = {
          type: "poly",
          mode: mapFogMode
        };
      } else if (mapFogShape === "brush") {
        mapActiveFogDraft = {
          type: "brush",
          points: [{ x: ptr.worldX, y: ptr.worldY }],
          radius: 24,
          mode: mapFogMode
        };
      }

    } else if (mapCurrentTool === "ping") {
      createMapPing(ptr.worldX, ptr.worldY, mapPlayerColor);

    } else if (mapCurrentTool === "note") {
      createNewMapNoteAt(ptr.gridX, ptr.gridY);
    }
  };

  // Pointer Move
  const onPointerMove = (e) => {
    const ptr = getMapCanvasPointer(e);

    if (mapIsPanning) {
      mapCamera.x = ptr.screenX - mapPanStart.x;
      mapCamera.y = ptr.screenY - mapPanStart.y;
      resizeAndRenderOwlbearCanvas();
      return;
    }

    if (mapIsRotating && mapSelectedTokenId && activeMapState) {
      const selTok = (activeMapState.tokens || []).find(t => t.id === mapSelectedTokenId);
      if (selTok) {
        const angle = Math.atan2(ptr.worldX - mapRotateCenter.x, -(ptr.worldY - mapRotateCenter.y));
        selTok.rotation = angle;
        resizeAndRenderOwlbearCanvas();
      }
      return;
    }

    if (mapDraggingToken && activeMapState) {
      const g = mapCamera.gridSize;
      let targetWx = ptr.worldX + mapDragOffset.x;
      let targetWy = ptr.worldY + mapDragOffset.y;
      let targetGx = targetWx / g;
      let targetGy = targetWy / g;

      if (mapSnapToGrid && !e.altKey) {
        // Snap to nearest half or full grid unit
        targetGx = Math.round(targetGx * 2) / 2;
        targetGy = Math.round(targetGy * 2) / 2;
      }

      const dx = targetGx - mapDraggingToken.x;
      const dy = targetGy - mapDraggingToken.y;

      mapDraggingToken.x = targetGx;
      mapDraggingToken.y = targetGy;

      // Owlbear Mount Attachment: Move all riders with the mount!
      if (mapDragRiders && mapDragRiders.length > 0) {
        mapDragRiders.forEach(r => {
          r.token.x += dx;
          r.token.y += dy;
        });
      }

      // Keep token popover in position
      positionTokenPopover(mapDraggingToken);
      resizeAndRenderOwlbearCanvas();
      return;
    }

    if (mapCurrentTool === "draw" && mapActiveDrawStroke) {
      const d = mapActiveDrawStroke;
      if (d.type === "brush") {
        d.points.push({ x: ptr.worldX, y: ptr.worldY });
      } else if (d.type === "line" || d.type === "cone") {
        d.p2 = { x: ptr.worldX, y: ptr.worldY };
      } else if (d.type === "rect") {
        d.x = Math.min(d.startX, ptr.worldX);
        d.y = Math.min(d.startY, ptr.worldY);
        d.w = Math.abs(ptr.worldX - d.startX);
        d.h = Math.abs(ptr.worldY - d.startY);
      } else if (d.type === "circle") {
        d.r = Math.hypot(ptr.worldX - d.cx, ptr.worldY - d.cy);
      }
      resizeAndRenderOwlbearCanvas();

    } else if (mapCurrentTool === "draw" && mapDrawShape === "erase" && e.buttons === 1) {
      eraseDrawingsNear(ptr.worldX, ptr.worldY);

    } else if (mapCurrentTool === "measure" && mapActiveMeasure) {
      mapActiveMeasure.p2 = { x: ptr.worldX, y: ptr.worldY };
      resizeAndRenderOwlbearCanvas();

    } else if (mapCurrentTool === "fog" && mapActiveFogDraft) {
      if (mapActiveFogDraft.type === "rect") {
        mapActiveFogDraft.x = Math.min(mapActiveFogDraft.startX, ptr.worldX);
        mapActiveFogDraft.y = Math.min(mapActiveFogDraft.startY, ptr.worldY);
        mapActiveFogDraft.w = Math.abs(ptr.worldX - mapActiveFogDraft.startX);
        mapActiveFogDraft.h = Math.abs(ptr.worldY - mapActiveFogDraft.startY);
      } else if (mapActiveFogDraft.type === "brush") {
        mapActiveFogDraft.points.push({ x: ptr.worldX, y: ptr.worldY });
      }
      resizeAndRenderOwlbearCanvas();
    }
  };

  // Pointer Up
  const onPointerUp = () => {
    if (mapIsPanning) {
      mapIsPanning = false;
    }

    if (mapIsRotating) {
      mapIsRotating = false;
      triggerMapAutosave();
    }

    if (mapDraggingToken) {
      if (activeMapState) {
        if (mapDraggingToken.x > (activeMapState.gridCols || 26) - 1) {
          activeMapState.gridCols = Math.min(250, Math.ceil(mapDraggingToken.x) + 2);
          syncMapUiControlsFromState();
        }
        if (mapDraggingToken.y > (activeMapState.gridRows || 18) - 1) {
          activeMapState.gridRows = Math.min(250, Math.ceil(mapDraggingToken.y) + 2);
          syncMapUiControlsFromState();
        }
      }
      mapDraggingToken = null;
      mapDragRiders = [];
      triggerMapAutosave();
    }

    if (mapCurrentTool === "draw" && mapActiveDrawStroke && activeMapState) {
      if (!activeMapState.drawings) activeMapState.drawings = [];
      activeMapState.drawings.push({
        id: "draw_" + Date.now(),
        ...mapActiveDrawStroke
      });
      mapActiveDrawStroke = null;
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    }

    if (mapCurrentTool === "fog" && mapActiveFogDraft && activeMapState) {
      if (mapActiveFogDraft.type === "rect" && mapActiveFogDraft.w > 4 && mapActiveFogDraft.h > 4) {
        if (!activeMapState.fogShapes) activeMapState.fogShapes = [];
        activeMapState.fogShapes.push({ ...mapActiveFogDraft });
        triggerMapAutosave();
      } else if (mapActiveFogDraft.type === "brush" && mapActiveFogDraft.points.length > 1) {
        if (!activeMapState.fogShapes) activeMapState.fogShapes = [];
        activeMapState.fogShapes.push({ ...mapActiveFogDraft });
        triggerMapAutosave();
      }
      if (mapActiveFogDraft.type !== "poly") {
        mapActiveFogDraft = null;
      }
      resizeAndRenderOwlbearCanvas();
    }
  };

  // Double click for Polygon Fog completion
  canvas.addEventListener("dblclick", () => {
    if (mapCurrentTool === "fog" && mapFogShape === "poly" && mapPolyPoints.length > 2 && activeMapState) {
      if (!activeMapState.fogShapes) activeMapState.fogShapes = [];
      activeMapState.fogShapes.push({
        type: "poly",
        points: [...mapPolyPoints],
        mode: mapFogMode
      });
      mapPolyPoints = [];
      mapActiveFogDraft = null;
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    }
  });

  // Attach mouse & touch handlers
  canvas.addEventListener("mousedown", onPointerDown);
  window.addEventListener("mousemove", onPointerMove);
  window.addEventListener("mouseup", onPointerUp);

  canvas.addEventListener("touchstart", onPointerDown, { passive: true });
  window.addEventListener("touchmove", onPointerMove, { passive: true });
  window.addEventListener("touchend", onPointerUp);
}

/* --------------------------------------------------------------------------
   TOKEN CONTEXT POPOVER & MANIPULATION
   -------------------------------------------------------------------------- */

function updateTokenPopoverAvatar(token) {
  const avatar = document.getElementById("vttTokPopAvatar");
  if (!avatar || !token) return;
  const baseColor = token.color || "#3b82f6";
  avatar.style.backgroundColor = baseColor;
  avatar.style.boxShadow = `0 0 12px ${baseColor}77, inset 0 2px 4px rgba(255, 255, 255, 0.3)`;
  if (token.img) {
    avatar.style.backgroundImage = `url("${token.img}")`;
    avatar.textContent = "";
  } else {
    avatar.style.backgroundImage = "none";
    avatar.textContent = (token.monogram || token.name?.slice(0, 3) || "TOK").toUpperCase();
  }
}

function selectMapToken(tokenId, ptr) {
  mapSelectedTokenId = tokenId;
  mapSelectedNoteId = null;
  closeMapNotePopover();

  const token = (activeMapState?.tokens || []).find(t => t.id === tokenId);
  if (!token) return;

  const pop = document.getElementById("vttTokenPopover");
  if (!pop) return;

  updateTokenPopoverAvatar(token);

  // Fill popover inputs
  const nameInput = document.getElementById("vttTokNameInput");
  if (nameInput) nameInput.value = token.name || "";

  const sizeSelect = document.getElementById("vttTokSizeSelect");
  if (sizeSelect) sizeSelect.value = String(token.size || 1);

  const layerSelect = document.getElementById("vttTokLayerSelect");
  if (layerSelect) layerSelect.value = token.layer || "character";

  const hideBtn = document.getElementById("vttTokHideBtn");
  if (hideBtn) hideBtn.classList.toggle("active", !!token.isHidden);

  const lockBtn = document.getElementById("vttTokLockBtn");
  if (lockBtn) lockBtn.classList.toggle("active", !!token.isLocked);

  const initBtn = document.getElementById("vttTokInitToggleBtn");
  if (initBtn) {
    const inInit = (activeMapState?.initiative || []).some(it => it.tokenId === token.id);
    initBtn.classList.toggle("active", inInit);
  }

  // Owlbear 8 Status Rings
  const rings = token.rings || [];
  document.querySelectorAll("#vttTokConditionsRow .map-ring-dot").forEach(dot => {
    const color = dot.dataset.ring;
    dot.classList.toggle("active", rings.includes(color));
  });

  // Close custom dropdown menu initially when selecting a token
  const dropMenu = document.getElementById("vttStatusDropdownMenu");
  const dropBtn = document.getElementById("vttStatusDropdownBtn");
  if (dropMenu) dropMenu.style.display = "none";
  if (dropBtn) dropBtn.classList.remove("open");

  // Populate Active Conditions Row & Custom Dropdown Options
  renderTokenConditionChips(token);
  renderCustomStatusDropdown(token);

  pop.style.display = "flex";
  positionTokenPopover(token);
  resizeAndRenderOwlbearCanvas();
}

const MAP_CONDITION_KEYS_LIST = [
  "blinded", "charmed", "deafened", "frightened", "grappled",
  "incapacitated", "invisible", "paralyzed", "petrified", "poisoned",
  "prone", "restrained", "stunned", "unconscious", "exhaustion"
];

const MAP_COMBAT_STATUS_KEYS_LIST = [
  "concentration", "blessed", "hexed", "target", "raging", "dodging", "hidden"
];

function renderCustomStatusDropdown(token) {
  const condGrid = document.getElementById("vttStatusGridConditions");
  const combatGrid = document.getElementById("vttStatusGridCombat");
  if (!condGrid || !combatGrid || !token) return;

  const activeConds = token.conditions || [];

  const buildOptionBtn = (key) => {
    const meta = MAP_CONDITIONS[key] || { label: key, color: "#d4af37" };
    const isActive = activeConds.includes(key);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "map-status-opt-btn" + (isActive ? " active" : "");
    btn.innerHTML = `
      <span class="map-status-opt-dot" style="background:${meta.color}; color:${meta.color};"></span>
      <span class="map-status-opt-name">${escapeHtml(meta.label)}</span>
    `;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!Array.isArray(token.conditions)) token.conditions = [];
      const idx = token.conditions.indexOf(key);
      if (idx >= 0) {
        token.conditions.splice(idx, 1);
      } else {
        token.conditions.push(key);
      }
      renderTokenConditionChips(token);
      renderCustomStatusDropdown(token);
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    });
    return btn;
  };

  condGrid.innerHTML = "";
  MAP_CONDITION_KEYS_LIST.forEach(k => condGrid.appendChild(buildOptionBtn(k)));

  combatGrid.innerHTML = "";
  MAP_COMBAT_STATUS_KEYS_LIST.forEach(k => combatGrid.appendChild(buildOptionBtn(k)));
}

function renderTokenConditionChips(token) {
  const row = document.getElementById("vttActiveConditionsRow");
  const countBadge = document.getElementById("vttTokCondCountBadge");
  if (!row) return;
  row.innerHTML = "";

  const conditions = token.conditions || [];
  if (countBadge) {
    if (conditions.length > 0) {
      countBadge.textContent = `${conditions.length} Active`;
      countBadge.style.display = "inline-block";
    } else {
      countBadge.style.display = "none";
    }
  }

  conditions.forEach(condKey => {
    const meta = MAP_CONDITIONS[condKey] || { label: condKey, color: "#d4af37" };
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "map-cond-chip";
    chip.style.borderColor = `${meta.color}88`;
    chip.style.background = `${meta.color}24`;
    chip.title = `Remove ${meta.label}`;
    chip.innerHTML = `
      <span class="map-cond-chip-dot" style="background:${meta.color}; color:${meta.color};"></span>
      <span>${escapeHtml(meta.label)}</span>
      <span class="map-cond-chip-x">&times;</span>
    `;
    chip.addEventListener("click", () => {
      token.conditions = (token.conditions || []).filter(c => c !== condKey);
      renderTokenConditionChips(token);
      renderCustomStatusDropdown(token);
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    });
    row.appendChild(chip);
  });
}

function positionTokenPopover(token) {
  const pop = document.getElementById("vttTokenPopover");
  const canvas = document.getElementById("owlbearMapCanvas");
  if (!pop || !canvas || !token) return;

  const g = mapCamera.gridSize;
  const wx = token.x * g;
  const wy = token.y * g;
  const screenX = wx * mapCamera.zoom + mapCamera.x;
  const screenY = wy * mapCamera.zoom + mapCamera.y;
  const radius = ((token.size || 1) * g * mapCamera.zoom) / 2;

  const popW = pop.offsetWidth || 312;
  const popH = pop.offsetHeight || 245;
  let posX = screenX - popW / 2;
  let posY = screenY - radius - popH - 12;

  if (posY < 50) posY = screenY + radius + 14;
  posX = Math.max(10, Math.min(window.innerWidth - popW - 10, posX));

  pop.style.left = `${posX}px`;
  pop.style.top = `${posY}px`;
}

function closeMapTokenPopover() {
  const pop = document.getElementById("vttTokenPopover");
  if (pop) pop.style.display = "none";
  const dropMenu = document.getElementById("vttStatusDropdownMenu");
  const dropBtn = document.getElementById("vttStatusDropdownBtn");
  if (dropMenu) dropMenu.style.display = "none";
  if (dropBtn) dropBtn.classList.remove("open");
}

function deselectAllMapObjects() {
  mapSelectedTokenId = null;
  mapSelectedNoteId = null;
  closeMapTokenPopover();
  closeMapNotePopover();
  resizeAndRenderOwlbearCanvas();
}

function initMapTokenPopoverListeners() {
  document.getElementById("vttTokCloseBtn")?.addEventListener("click", () => {
    deselectAllMapObjects();
  });

  // Name rename
  document.getElementById("vttTokNameInput")?.addEventListener("input", (e) => {
    if (!mapSelectedTokenId || !activeMapState) return;
    const tok = (activeMapState.tokens || []).find(t => t.id === mapSelectedTokenId);
    if (tok) {
      tok.name = e.target.value.trim();
      updateTokenPopoverAvatar(tok);
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    }
  });

  // Custom Status Dropdown Trigger Button
  document.getElementById("vttStatusDropdownBtn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    const menu = document.getElementById("vttStatusDropdownMenu");
    const btn = document.getElementById("vttStatusDropdownBtn");
    if (!menu || !btn) return;
    const isOpen = isElVisible(menu);
    menu.style.display = isOpen ? "none" : "block";
    btn.classList.toggle("open", !isOpen);
  });

  // Condition Select Dropdown (fallback)
  document.getElementById("vttAddConditionSelect")?.addEventListener("change", (e) => {
    const condKey = e.target.value;
    if (!condKey || !mapSelectedTokenId || !activeMapState) return;
    const tok = (activeMapState.tokens || []).find(t => t.id === mapSelectedTokenId);
    if (!tok) return;

    if (!Array.isArray(tok.conditions)) tok.conditions = [];
    if (!tok.conditions.includes(condKey)) {
      tok.conditions.push(condKey);
      renderTokenConditionChips(tok);
      renderCustomStatusDropdown(tok);
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    }
    e.target.value = "";
  });

  // 8 Status Rings
  document.querySelectorAll("#vttTokConditionsRow .map-ring-dot").forEach(dot => {
    dot.addEventListener("click", () => {
      if (!mapSelectedTokenId || !activeMapState) return;
      const tok = (activeMapState.tokens || []).find(t => t.id === mapSelectedTokenId);
      if (!tok) return;

      const ringColor = dot.dataset.ring;
      if (!Array.isArray(tok.rings)) tok.rings = [];

      const idx = tok.rings.indexOf(ringColor);
      if (idx >= 0) {
        tok.rings.splice(idx, 1);
        dot.classList.remove("active");
      } else {
        tok.rings.push(ringColor);
        dot.classList.add("active");
      }
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    });
  });

  // Size select
  document.getElementById("vttTokSizeSelect")?.addEventListener("change", (e) => {
    if (!mapSelectedTokenId || !activeMapState) return;
    const tok = (activeMapState.tokens || []).find(t => t.id === mapSelectedTokenId);
    if (tok) {
      tok.size = parseFloat(e.target.value) || 1;
      positionTokenPopover(tok);
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    }
  });

  // Layer select
  document.getElementById("vttTokLayerSelect")?.addEventListener("change", (e) => {
    if (!mapSelectedTokenId || !activeMapState) return;
    const tok = (activeMapState.tokens || []).find(t => t.id === mapSelectedTokenId);
    if (tok) {
      tok.layer = e.target.value;
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    }
  });

  // Hide button
  document.getElementById("vttTokHideBtn")?.addEventListener("click", () => {
    if (!mapSelectedTokenId || !activeMapState) return;
    const tok = (activeMapState.tokens || []).find(t => t.id === mapSelectedTokenId);
    if (tok) {
      tok.isHidden = !tok.isHidden;
      document.getElementById("vttTokHideBtn")?.classList.toggle("active", !!tok.isHidden);
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    }
  });

  // Lock button
  document.getElementById("vttTokLockBtn")?.addEventListener("click", () => {
    if (!mapSelectedTokenId || !activeMapState) return;
    const tok = (activeMapState.tokens || []).find(t => t.id === mapSelectedTokenId);
    if (tok) {
      tok.isLocked = !tok.isLocked;
      document.getElementById("vttTokLockBtn")?.classList.toggle("active", !!tok.isLocked);
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    }
  });

  // Close custom status dropdown when clicking elsewhere inside popover
  document.getElementById("vttTokenPopover")?.addEventListener("click", (e) => {
    const wrap = document.getElementById("vttStatusDropdownWrap");
    if (wrap && !wrap.contains(e.target)) {
      const menu = document.getElementById("vttStatusDropdownMenu");
      const btn = document.getElementById("vttStatusDropdownBtn");
      if (menu) menu.style.display = "none";
      if (btn) btn.classList.remove("open");
    }
  });

  // Init toggle button
  document.getElementById("vttTokInitToggleBtn")?.addEventListener("click", () => {
    if (!mapSelectedTokenId || !activeMapState) return;
    const tok = (activeMapState.tokens || []).find(t => t.id === mapSelectedTokenId);
    if (!tok) return;

    if (!activeMapState.initiative) activeMapState.initiative = [];
    const existing = activeMapState.initiative.find(it => it.tokenId === tok.id);
    if (existing) {
      activeMapState.initiative = activeMapState.initiative.filter(it => it.tokenId !== tok.id);
      document.getElementById("vttTokInitToggleBtn")?.classList.remove("active");
      showStatus(`Removed ${tok.name} from Initiative.`);
    } else {
      const roll = Math.floor(Math.random() * 20) + 1;
      activeMapState.initiative.push({
        id: "init_" + Date.now(),
        tokenId: tok.id,
        name: tok.name,
        monogram: tok.monogram || tok.name.slice(0, 3).toUpperCase(),
        color: tok.color || "#3b82f6",
        val: roll
      });
      document.getElementById("vttTokInitToggleBtn")?.classList.add("active");
      showStatus(`Added ${tok.name} to Initiative (Roll: ${roll}).`);
    }
    renderMapInitiativeList();
    triggerMapAutosave();
  });

  // Duplicate button
  document.getElementById("vttTokDupBtn")?.addEventListener("click", () => {
    if (!mapSelectedTokenId || !activeMapState) return;
    const tok = (activeMapState.tokens || []).find(t => t.id === mapSelectedTokenId);
    if (!tok) return;

    const cloned = JSON.parse(JSON.stringify(tok));
    cloned.id = "tok_" + Date.now();
    cloned.x += 1;
    cloned.y += 1;
    cloned.name = `${tok.name} (Copy)`;
    if (!Array.isArray(cloned.conditions)) cloned.conditions = [...(tok.conditions || [])];
    if (!Array.isArray(cloned.rings)) cloned.rings = [...(tok.rings || [])];
    activeMapState.tokens.push(cloned);

    selectMapToken(cloned.id);
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
    updateMapActiveTokensList();
  });

  // Delete button
  document.getElementById("vttTokDelBtn")?.addEventListener("click", () => {
    if (!mapSelectedTokenId || !activeMapState) return;
    activeMapState.tokens = (activeMapState.tokens || []).filter(t => t.id !== mapSelectedTokenId);
    deselectAllMapObjects();
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
    updateMapActiveTokensList();
  });
}

/* --------------------------------------------------------------------------
   STICKY NOTE POPOVER & CREATION
   -------------------------------------------------------------------------- */

function createNewMapNoteAt(gridX, gridY) {
  if (!activeMapState) return;
  if (!activeMapState.notes) activeMapState.notes = [];

  const noteId = "note_" + Date.now();
  const note = {
    id: noteId,
    text: "Room Note...",
    x: Math.round(gridX),
    y: Math.round(gridY),
    color: "#fef08a"
  };
  activeMapState.notes.push(note);
  selectMapNote(noteId);
  triggerMapAutosave();
  resizeAndRenderOwlbearCanvas();
}

function selectMapNote(noteId, ptr) {
  mapSelectedNoteId = noteId;
  mapSelectedTokenId = null;
  closeMapTokenPopover();

  const note = (activeMapState?.notes || []).find(n => n.id === noteId);
  if (!note) return;

  const pop = document.getElementById("vttNotePopover");
  if (!pop) return;

  const textInput = document.getElementById("vttNoteTextInput");
  if (textInput) textInput.value = note.text || "";

  document.querySelectorAll("#vttNoteColorSwatches .map-ring-dot").forEach(dot => {
    dot.classList.toggle("active", dot.dataset.noteColor === note.color);
  });

  // Position popover
  const g = mapCamera.gridSize;
  const wx = note.x * g;
  const wy = note.y * g;
  const screenX = wx * mapCamera.zoom + mapCamera.x;
  const screenY = wy * mapCamera.zoom + mapCamera.y;

  pop.style.left = `${Math.max(10, screenX)}px`;
  pop.style.top = `${Math.max(50, screenY - 140)}px`;
  pop.style.display = "block";
  resizeAndRenderOwlbearCanvas();
}

function closeMapNotePopover() {
  const pop = document.getElementById("vttNotePopover");
  if (pop) pop.style.display = "none";
}

function initMapNotePopoverListeners() {
  document.getElementById("vttNoteCloseBtn")?.addEventListener("click", () => {
    closeMapNotePopover();
    mapSelectedNoteId = null;
    resizeAndRenderOwlbearCanvas();
  });

  document.getElementById("vttNoteTextInput")?.addEventListener("input", (e) => {
    if (!mapSelectedNoteId || !activeMapState) return;
    const note = (activeMapState.notes || []).find(n => n.id === mapSelectedNoteId);
    if (note) {
      note.text = e.target.value;
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    }
  });

  document.querySelectorAll("#vttNoteColorSwatches .map-ring-dot").forEach(dot => {
    dot.addEventListener("click", () => {
      if (!mapSelectedNoteId || !activeMapState) return;
      const note = (activeMapState.notes || []).find(n => n.id === mapSelectedNoteId);
      if (note) {
        note.color = dot.dataset.noteColor;
        document.querySelectorAll("#vttNoteColorSwatches .map-ring-dot").forEach(d => {
          d.classList.toggle("active", d === dot);
        });
        triggerMapAutosave();
        resizeAndRenderOwlbearCanvas();
      }
    });
  });

  document.getElementById("vttNoteDelBtn")?.addEventListener("click", () => {
    if (!mapSelectedNoteId || !activeMapState) return;
    activeMapState.notes = (activeMapState.notes || []).filter(n => n.id !== mapSelectedNoteId);
    closeMapNotePopover();
    mapSelectedNoteId = null;
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });
}

function closeAllMapPopovers() {
  closeMapTokenPopover();
  closeMapNotePopover();
}

/* --------------------------------------------------------------------------
   BOTTOM-LEFT DRAWERS (MAPS, TOKENS, DICE, INITIATIVE)
   -------------------------------------------------------------------------- */

function openMapDrawer(tabName) {
  const drawer = document.getElementById("vttRightDrawer");
  if (!drawer) return;

  drawer.style.display = "flex";

  // Switch active tab header
  document.querySelectorAll(".vtt-drawer-tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.drawerTab === tabName);
  });

  // Switch pane
  const paneMaps = document.getElementById("vttDrawerPaneMaps");
  const paneTokens = document.getElementById("vttDrawerPaneTokens");
  const paneInit = document.getElementById("vttDrawerPaneInit");

  if (paneMaps) paneMaps.style.display = tabName === "maps" ? "flex" : "none";
  if (paneTokens) paneTokens.style.display = tabName === "tokens" ? "flex" : "none";
  if (paneInit) paneInit.style.display = tabName === "init" ? "flex" : "none";

  if (tabName === "tokens") renderMapPresetTokensGrid(mapTokenCatFilter, mapTokenSearchQuery);
}

function closeMapDrawer() {
  const drawer = document.getElementById("vttRightDrawer");
  if (drawer) drawer.style.display = "none";
}

function initMapBottomDrawersListeners() {
  // Trigger buttons in bottom dock bar
  document.querySelectorAll("#mapBottomDockBar .map-bottom-dock-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const drawer = document.getElementById("vttRightDrawer");
      const target = btn.dataset.openDrawer;
      if (drawer && isElVisible(drawer)) {
        const activeTab = drawer.querySelector(".vtt-drawer-tab.active")?.dataset.drawerTab;
        if (activeTab === target) {
          closeMapDrawer();
          return;
        }
      }
      openMapDrawer(target);
    });
  });

  // Drawer tab buttons
  document.querySelectorAll(".vtt-drawer-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      openMapDrawer(tab.dataset.drawerTab);
    });
  });

  document.getElementById("vttDrawerCloseBtn")?.addEventListener("click", closeMapDrawer);

  // Maps Pane: File Upload
  const uploadInput = document.getElementById("vttUploadMapInput");
  if (uploadInput) {
    uploadInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file || !activeMapState) return;

      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const off = document.createElement("canvas");
          const maxDim = 1600;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          off.width = w;
          off.height = h;
          off.getContext("2d").drawImage(img, 0, 0, w, h);
          activeMapState.customMapUrl = off.toDataURL("image/jpeg", 0.8);
          triggerMapAutosave();
          resizeAndRenderOwlbearCanvas();
          showStatus("Custom map uploaded!");
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Maps Pane: URL Apply
  document.getElementById("vttApplyMapUrlBtn")?.addEventListener("click", () => {
    const input = document.getElementById("vttCustomMapUrlInput");
    if (!input || !activeMapState) return;
    const url = input.value.trim();
    activeMapState.customMapUrl = url || null;
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
    showStatus(url ? "Map URL applied!" : "Cleared custom map image.");
  });

  // Maps Pane: Grid cols / rows / color
  document.getElementById("vttGridColsInput")?.addEventListener("change", (e) => {
    if (!activeMapState) return;
    activeMapState.gridCols = Math.max(6, Math.min(100, parseInt(e.target.value, 10) || 26));
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  document.getElementById("vttGridRowsInput")?.addEventListener("change", (e) => {
    if (!activeMapState) return;
    activeMapState.gridRows = Math.max(6, Math.min(100, parseInt(e.target.value, 10) || 18));
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  document.getElementById("vttGridColorSelect")?.addEventListener("change", (e) => {
    if (!activeMapState) return;
    activeMapState.gridColor = e.target.value;
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  // Built-in Scene cards
  document.querySelectorAll("#vttSceneList .vtt-scene-card").forEach(card => {
    card.addEventListener("click", () => {
      if (!activeMapState) return;
      const scene = card.dataset.scene;
      activeMapState.scene = scene;
      activeMapState.customMapUrl = null;
      const meta = MAP_SCENE_CATALOG[scene];
      if (meta) {
        activeMapState.gridCols = meta.cols;
        activeMapState.gridRows = meta.rows;
      }
      syncMapUiControlsFromState();
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
      showStatus(`Switched terrain: ${meta?.title || scene}`);
    });
  });

  // Tokens Pane: Search Input
  document.getElementById("vttTokenSearchInput")?.addEventListener("input", (e) => {
    mapTokenSearchQuery = e.target.value;
    renderMapPresetTokensGrid(mapTokenCatFilter, mapTokenSearchQuery);
  });

  // Tokens Pane: Category Filter
  document.querySelectorAll(".map-tok-cat-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".map-tok-cat-pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      mapTokenCatFilter = pill.dataset.tokCat || "all";
      renderMapPresetTokensGrid(mapTokenCatFilter, mapTokenSearchQuery);
    });
  });

  // Custom Token Creator
  document.getElementById("vttAddCustomTokBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    const nameInput = document.getElementById("vttCustomTokName");
    const sizeSelect = document.getElementById("vttCustomTokSize");
    const layerSelect = document.getElementById("vttCustomTokLayer");
    const colorInput = document.getElementById("vttCustomTokColor");
    const imgInput = document.getElementById("vttCustomTokImg");

    const name = (nameInput && nameInput.value.trim()) || "Token";
    const size = parseFloat(sizeSelect?.value) || 1;
    const layer = layerSelect?.value || "character";
    const color = colorInput?.value || "#d4af37";
    const imgUrl = imgInput?.value.trim() || null;

    if (!activeMapState.tokens) activeMapState.tokens = [];
    const world = getMapWorldDimensions();

    const tok = {
      id: "tok_" + Date.now(),
      name: name,
      monogram: name.slice(0, 3).toUpperCase(),
      img: imgUrl,
      size: size,
      layer: layer,
      color: color,
      rotation: 0,
      rings: [color],
      conditions: [],
      x: Math.round(world.cols / 2),
      y: Math.round(world.rows / 2)
    };
    activeMapState.tokens.push(tok);
    if (nameInput) nameInput.value = "";
    if (imgInput) imgInput.value = "";

    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
    updateMapActiveTokensList();
    showStatus(`Added ${name} to map!`);
  });

  // Custom Token File Upload
  document.getElementById("vttCustomTokFileInput")?.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const imgInput = document.getElementById("vttCustomTokImg");
      if (imgInput) imgInput.value = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("vttClearAllTokensBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    openConfirmModal({
      title: "Clear Map Tokens",
      message: "Remove all tokens from the map?",
      confirmLabel: "Remove All",
      onConfirm: () => {
        activeMapState.tokens = [];
        deselectAllMapObjects();
        triggerMapAutosave();
        resizeAndRenderOwlbearCanvas();
        updateMapActiveTokensList();
      }
    });
  });

  document.getElementById("vttSyncPartyTokensBtn")?.addEventListener("click", () => {
    syncConnectedPartyTokensToMap();
  });

  // Initiative Tracker Listeners
  document.getElementById("mapInitNextTurnBtn")?.addEventListener("click", () => {
    if (!activeMapState || !activeMapState.initiative || activeMapState.initiative.length === 0) return;
    activeMapState.activeInitIndex = ((activeMapState.activeInitIndex || 0) + 1) % activeMapState.initiative.length;
    renderMapInitiativeList();
    triggerMapAutosave();
    const curTurn = activeMapState.initiative[activeMapState.activeInitIndex];
    if (curTurn) broadcastActiveTurnToParty(curTurn);
  });

  document.getElementById("mapInitSortBtn")?.addEventListener("click", () => {
    if (!activeMapState || !activeMapState.initiative) return;
    activeMapState.initiative.sort((a, b) => (b.val || 0) - (a.val || 0));
    activeMapState.activeInitIndex = 0;
    renderMapInitiativeList();
    triggerMapAutosave();
    if (activeMapState.initiative[0]) broadcastActiveTurnToParty(activeMapState.initiative[0]);
  });

  document.getElementById("mapInitClearBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    activeMapState.initiative = [];
    activeMapState.activeInitIndex = 0;
    renderMapInitiativeList();
    triggerMapAutosave();
  });
}

function renderMapPresetTokensGrid(catFilter = "all", searchQuery = "") {
  const grid = document.getElementById("vttPresetTokensGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const q = (searchQuery || "").trim().toLowerCase();

  Object.entries(MAP_PRESET_TOKENS).forEach(([key, preset]) => {
    if (catFilter !== "all" && preset.cat !== catFilter) return;
    if (q && !preset.name.toLowerCase().includes(q) && !(preset.monogram || "").toLowerCase().includes(q)) return;

    const item = document.createElement("button");
    item.type = "button";
    item.className = "vtt-preset-token-btn";
    item.draggable = true;
    item.dataset.presetKey = key;
    item.title = `Click or drag to place ${preset.name}`;

    item.innerHTML = `
      <div class="pt-badge" style="background:${preset.color};">
        ${escapeHtml(preset.monogram)}
      </div>
      <span class="pt-name">${escapeHtml(preset.name)}</span>
    `;

    // Click to spawn in center
    item.addEventListener("click", () => {
      spawnMapTokenFromPreset(preset);
    });

    // Drag and drop onto canvas
    item.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("application/json", JSON.stringify(preset));
    });

    grid.appendChild(item);
  });
}

function spawnMapTokenFromPreset(preset, gridPos = null) {
  if (!activeMapState) return;
  if (!activeMapState.tokens) activeMapState.tokens = [];

  const world = getMapWorldDimensions();
  const gx = gridPos ? gridPos.x : Math.round(world.cols / 2);
  const gy = gridPos ? gridPos.y : Math.round(world.rows / 2);

  const tok = {
    id: "tok_" + Date.now() + "_" + Math.random().toString(36).substr(2, 4),
    name: preset.name,
    monogram: preset.monogram,
    size: preset.size || 1,
    layer: preset.layer || "character",
    color: preset.color || "#3b82f6",
    rotation: 0,
    rings: [preset.color || "#3b82f6"],
    conditions: preset.conditions ? [...preset.conditions] : [],
    x: gx,
    y: gy
  };

  activeMapState.tokens.push(tok);
  triggerMapAutosave();
  resizeAndRenderOwlbearCanvas();
  updateMapActiveTokensList();
  showStatus(`Spawned ${tok.name} on map!`);
}

function updateMapActiveTokensList() {
  const list = document.getElementById("vttActiveTokensList");
  if (!list || !activeMapState) return;
  list.innerHTML = "";

  const tokens = activeMapState.tokens || [];
  if (tokens.length === 0) {
    list.innerHTML = '<span style="font-size:0.75rem; color:var(--text-dim);">No tokens on map.</span>';
    return;
  }

  tokens.forEach(tok => {
    const row = document.createElement("div");
    row.className = "vtt-active-token-row";
    row.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.4rem; overflow:hidden;">
        <span class="map-tok-avatar-mini" style="background:${tok.color || '#3b82f6'};">${escapeHtml(tok.monogram || tok.name?.slice(0, 2).toUpperCase() || 'TK')}</span>
        <strong style="font-size:0.75rem; white-space:nowrap; text-overflow:ellipsis; overflow:hidden;">${escapeHtml(tok.name)}</strong>
      </div>
      <div style="display:flex; gap:0.25rem;">
        <button type="button" class="btn btn-ghost btn-xs btn-focus" title="Focus Token">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
        </button>
        <button type="button" class="btn btn-ghost btn-xs btn-del" style="color:#ef4444;" title="Delete">&times;</button>
      </div>
    `;

    row.querySelector(".btn-focus")?.addEventListener("click", () => {
      selectMapToken(tok.id);
      const g = mapCamera.gridSize;
      const canvas = document.getElementById("owlbearMapCanvas");
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        mapCamera.x = rect.width / 2 - (tok.x * g * mapCamera.zoom);
        mapCamera.y = rect.height / 2 - (tok.y * g * mapCamera.zoom);
        resizeAndRenderOwlbearCanvas();
      }
    });

    row.querySelector(".btn-del")?.addEventListener("click", () => {
      activeMapState.tokens = (activeMapState.tokens || []).filter(t => t.id !== tok.id);
      deselectAllMapObjects();
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
      updateMapActiveTokensList();
    });

    list.appendChild(row);
  });
}

function renderMapInitiativeList() {
  const list = document.getElementById("mapInitTrackerList");
  if (!list || !activeMapState) return;
  list.innerHTML = "";

  const initList = activeMapState.initiative || [];
  if (initList.length === 0) {
    list.innerHTML = '<span style="font-size:0.75rem; color:var(--text-dim);">No tokens in initiative. Select a token and click Init.</span>';
    return;
  }

  const activeIdx = activeMapState.activeInitIndex || 0;

  initList.forEach((it, idx) => {
    const item = document.createElement("div");
    item.className = "map-init-item" + (idx === activeIdx ? " active" : "");
    item.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.4rem;">
        <span class="map-tok-avatar-mini" style="background:${it.color || '#d4af37'};">${escapeHtml(it.monogram || it.name?.slice(0, 2).toUpperCase() || 'TK')}</span>
        <strong style="font-size:0.75rem;">${escapeHtml(it.name)}</strong>
      </div>
      <div style="display:flex; align-items:center; gap:0.4rem;">
        <input type="number" class="vtt-tok-num-input init-score-input" value="${it.val || 0}" style="width:42px;" />
        <button type="button" class="map-drawer-close-x init-del-btn" style="font-size:1.1rem;">&times;</button>
      </div>
    `;

    item.querySelector(".init-score-input")?.addEventListener("change", (e) => {
      it.val = parseInt(e.target.value, 10) || 0;
      triggerMapAutosave();
    });

    item.querySelector(".init-del-btn")?.addEventListener("click", () => {
      activeMapState.initiative = activeMapState.initiative.filter(itemX => itemX.id !== it.id);
      renderMapInitiativeList();
      triggerMapAutosave();
    });

    list.appendChild(item);
  });
}

/* --------------------------------------------------------------------------
   RIGHT TOOL DOCK & SUB-TOOLBAR CONTROLLERS
   -------------------------------------------------------------------------- */

function setMapActiveTool(toolName) {
  mapCurrentTool = toolName;

  document.querySelectorAll("#vttLeftDock .map-dock-tool-btn[data-vtt-tool]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.vttTool === toolName);
  });

  const subBar = document.getElementById("vttSubToolbar");
  const fogGroup = document.getElementById("vttSubFogGroup");
  const drawGroup = document.getElementById("vttSubDrawGroup");
  const measureGroup = document.getElementById("vttSubMeasureGroup");

  if (subBar) {
    if (toolName === "fog" || toolName === "draw" || toolName === "measure") {
      subBar.style.display = "flex";
      if (fogGroup) fogGroup.style.display = toolName === "fog" ? "flex" : "none";
      if (drawGroup) drawGroup.style.display = toolName === "draw" ? "flex" : "none";
      if (measureGroup) measureGroup.style.display = toolName === "measure" ? "flex" : "none";
    } else {
      subBar.style.display = "none";
    }
  }

  const canvas = document.getElementById("owlbearMapCanvas");
  if (canvas) {
    canvas.className = `map-vtt-canvas tool-${toolName}`;
  }

  if (toolName !== "measure") {
    mapActiveMeasure = null;
  }

  resizeAndRenderOwlbearCanvas();
}

function eraseDrawingsNear(wx, wy) {
  if (!activeMapState || !activeMapState.drawings) return;
  const threshold = 18;
  const beforeLen = activeMapState.drawings.length;

  activeMapState.drawings = activeMapState.drawings.filter(d => {
    if (d.type === "brush" && Array.isArray(d.points)) {
      return !d.points.some(pt => Math.hypot(pt.x - wx, pt.y - wy) < threshold);
    }
    if (d.type === "line" && d.p1 && d.p2) {
      const midX = (d.p1.x + d.p2.x) / 2;
      const midY = (d.p1.y + d.p2.y) / 2;
      return Math.hypot(midX - wx, midY - wy) >= threshold &&
             Math.hypot(d.p1.x - wx, d.p1.y - wy) >= threshold &&
             Math.hypot(d.p2.x - wx, d.p2.y - wy) >= threshold;
    }
    if (d.type === "rect") {
      return !(wx >= d.x && wx <= d.x + d.w && wy >= d.y && wy <= d.y + d.h);
    }
    if (d.type === "circle") {
      return Math.hypot(wx - d.cx, wy - d.cy) >= (d.r + threshold);
    }
    return true;
  });

  if (activeMapState.drawings.length !== beforeLen) {
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  }
}

function createMapPing(wx, wy, color) {
  mapPings.push({
    x: wx,
    y: wy,
    color: color || mapPlayerColor || "#ef4444",
    startTime: Date.now()
  });
  resizeAndRenderOwlbearCanvas();
}

function initMapToolDockListeners() {
  document.querySelectorAll("#vttLeftDock .map-dock-tool-btn[data-vtt-tool]").forEach(btn => {
    btn.addEventListener("click", () => {
      setMapActiveTool(btn.dataset.vttTool);
    });
  });

  // Toggle Grid
  const toggleGridBtn = document.getElementById("vttToggleGridBtn");
  if (toggleGridBtn) {
    toggleGridBtn.addEventListener("click", () => {
      mapShowGrid = !mapShowGrid;
      toggleGridBtn.classList.toggle("active", mapShowGrid);
      resizeAndRenderOwlbearCanvas();
      showStatus(mapShowGrid ? "Grid Enabled" : "Grid Hidden");
    });
  }

  // Toggle Snap to Grid
  const toggleSnapBtn = document.getElementById("vttToggleSnapBtn");
  if (toggleSnapBtn) {
    toggleSnapBtn.addEventListener("click", () => {
      mapSnapToGrid = !mapSnapToGrid;
      toggleSnapBtn.classList.toggle("active", mapSnapToGrid);
      showStatus(mapSnapToGrid ? "Snap to Grid: ON" : "Snap to Grid: OFF");
    });
  }

  // Reset / Fit View
  document.getElementById("vttResetViewBtn")?.addEventListener("click", () => {
    resetMapCameraToFit();
    resizeAndRenderOwlbearCanvas();
  });

  // Theater / Fullscreen Mode
  document.getElementById("owlbearTheaterToggleBtn")?.addEventListener("click", () => {
    const frame = document.getElementById("owlbearViewportFrame");
    if (frame) {
      frame.classList.toggle("vtt-theater-fullscreen");
      resetMapCameraToFit();
      resizeAndRenderOwlbearCanvas();
    }
  });

  // Zoom In / Out Buttons
  document.getElementById("vttZoomInBtn")?.addEventListener("click", () => {
    mapCamera.zoom = Math.min(3.5, mapCamera.zoom * 1.2);
    updateMapZoomReadout();
    resizeAndRenderOwlbearCanvas();
  });

  document.getElementById("vttZoomOutBtn")?.addEventListener("click", () => {
    mapCamera.zoom = Math.max(0.25, mapCamera.zoom * 0.82);
    updateMapZoomReadout();
    resizeAndRenderOwlbearCanvas();
  });

  // Fog Sub-panel Listeners
  document.getElementById("vttFogEnabledCheckbox")?.addEventListener("change", (e) => {
    if (!activeMapState) return;
    activeMapState.fogEnabled = e.target.checked;
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  const fogPreviewBtn = document.getElementById("vttFogPreviewToggleBtn");
  if (fogPreviewBtn) {
    fogPreviewBtn.addEventListener("click", () => {
      if (!activeMapState) return;
      activeMapState.fogPreviewDm = !activeMapState.fogPreviewDm;
      fogPreviewBtn.classList.toggle("active", activeMapState.fogPreviewDm);
      triggerMapAutosave();
      resizeAndRenderOwlbearCanvas();
    });
  }

  document.querySelectorAll("#vttSubFogGroup button[data-fog-shape]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#vttSubFogGroup button[data-fog-shape]").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      mapFogShape = btn.dataset.fogShape;
    });
  });

  document.getElementById("vttFogModeRevealBtn")?.addEventListener("click", () => {
    mapFogMode = "reveal";
    document.getElementById("vttFogModeRevealBtn")?.classList.add("active");
    document.getElementById("vttFogModeHideBtn")?.classList.remove("active");
  });

  document.getElementById("vttFogModeHideBtn")?.addEventListener("click", () => {
    mapFogMode = "hide";
    document.getElementById("vttFogModeHideBtn")?.classList.add("active");
    document.getElementById("vttFogModeRevealBtn")?.classList.remove("active");
  });

  document.getElementById("vttFogCoverAllBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    activeMapState.fogShapes = [];
    activeMapState.fogEnabled = true;
    document.getElementById("vttFogEnabledCheckbox")?.setAttribute("checked", "true");
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  document.getElementById("vttFogResetBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    openConfirmModal({
      title: "Clear Fog of War",
      message: "Clear all fog of war shapes?",
      confirmLabel: "Clear Fog",
      onConfirm: () => {
        activeMapState.fogShapes = [];
        activeMapState.fogEnabled = false;
        const chk = document.getElementById("vttFogEnabledCheckbox");
        if (chk) chk.checked = false;
        triggerMapAutosave();
        resizeAndRenderOwlbearCanvas();
      }
    });
  });

  document.getElementById("vttFogUndoBtn")?.addEventListener("click", () => {
    if (!activeMapState || !activeMapState.fogShapes || activeMapState.fogShapes.length === 0) return;
    activeMapState.fogShapes.pop();
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  // Draw Sub-panel Listeners
  document.querySelectorAll("#vttSubDrawGroup button[data-draw-shape]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#vttSubDrawGroup button[data-draw-shape]").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      mapDrawShape = btn.dataset.drawShape;
    });
  });

  document.querySelectorAll("#vttSubDrawGroup .vtt-color-swatch").forEach(swatch => {
    swatch.addEventListener("click", () => {
      document.querySelectorAll("#vttSubDrawGroup .vtt-color-swatch").forEach(s => s.classList.remove("active"));
      swatch.classList.add("active");
      mapDrawColor = swatch.dataset.color;
    });
  });

  document.getElementById("vttDrawFillCheckbox")?.addEventListener("change", (e) => {
    mapDrawFill = e.target.checked;
  });

  document.getElementById("vttDrawStrokeWidthSelect")?.addEventListener("change", (e) => {
    mapDrawWidth = parseInt(e.target.value, 10) || 4;
  });

  document.getElementById("vttUndoDrawingBtn")?.addEventListener("click", () => {
    if (!activeMapState || !activeMapState.drawings || activeMapState.drawings.length === 0) return;
    activeMapState.drawings.pop();
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  document.getElementById("vttClearDrawingsBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    openConfirmModal({
      title: "Clear Drawings",
      message: "Clear all drawings and shapes?",
      confirmLabel: "Clear Drawings",
      onConfirm: () => {
        activeMapState.drawings = [];
        triggerMapAutosave();
        resizeAndRenderOwlbearCanvas();
      }
    });
  });

  // Measure Sub-panel Listeners
  document.getElementById("vttMeasureRuleSelect")?.addEventListener("change", (e) => {
    mapMeasureRule = e.target.value;
    resizeAndRenderOwlbearCanvas();
  });

  document.getElementById("vttGridScaleInput")?.addEventListener("change", (e) => {
    if (!activeMapState) return;
    activeMapState.gridScale = parseInt(e.target.value, 10) || 5;
    updateMapZoomReadout();
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  document.getElementById("vttGridUnitInput")?.addEventListener("change", (e) => {
    if (!activeMapState) return;
    activeMapState.gridUnit = e.target.value || "ft";
    updateMapZoomReadout();
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  // Top-Left Header Listeners
  document.getElementById("mapBackToLobbyBtn")?.addEventListener("click", () => {
    triggerMapAutosave(true);
    showMapLobbyView();
  });

  document.getElementById("mapActiveTitleInput")?.addEventListener("input", (e) => {
    if (!activeMapState) return;
    activeMapState.name = e.target.value.trim() || "Tabletop Map";
    triggerMapAutosave();
  });

  document.getElementById("mapCopyRoomCodeBtn")?.addEventListener("click", () => {
    if (!activeMapRoomId) return;
    const inviteUrl = `${window.location.origin}${window.location.pathname}?map=${activeMapRoomId}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(inviteUrl).then(() => {
        showStatus(`Copied Map invite link: ${activeMapRoomId}`);
      }).catch(() => {
        openConfirmModal({
          title: "Map Room Code",
          message: "Copy this Map Room Code:",
          confirmLabel: "Done",
          cancelLabel: "",
          defaultValue: activeMapRoomId,
          inputPlaceholder: "Room Code"
        });
      });
    } else {
      openConfirmModal({
        title: "Map Room Code",
        message: "Copy this Map Room Code:",
        confirmLabel: "Done",
        cancelLabel: "",
        defaultValue: activeMapRoomId,
        inputPlaceholder: "Room Code"
      });
    }
  });

  document.getElementById("mapPlayerColorPicker")?.addEventListener("change", (e) => {
    mapPlayerColor = e.target.value;
    try {
      localStorage.setItem(MAP_PLAYER_COLOR_KEY, mapPlayerColor);
    } catch (err) {}
    showStatus("Player color updated!");
  });
}

/* --------------------------------------------------------------------------
   EXPANDABLE GRID CONTROLLERS (OWLBEAR DIRECTIONAL & BOUNDLESS EXPANSION)
   -------------------------------------------------------------------------- */

function expandMapGridDirection(dir, amount = 4) {
  if (!activeMapState) return;
  const g = mapCamera.gridSize;

  if (dir === "east") {
    activeMapState.gridCols = Math.min(250, (activeMapState.gridCols || 26) + amount);
    showStatus(`Grid expanded East (+${amount} columns). Size: ${activeMapState.gridCols}×${activeMapState.gridRows}`);

  } else if (dir === "south") {
    activeMapState.gridRows = Math.min(250, (activeMapState.gridRows || 18) + amount);
    showStatus(`Grid expanded South (+${amount} rows). Size: ${activeMapState.gridCols}×${activeMapState.gridRows}`);

  } else if (dir === "west") {
    activeMapState.gridCols = Math.min(250, (activeMapState.gridCols || 26) + amount);
    (activeMapState.tokens || []).forEach(t => { t.x += amount; });
    (activeMapState.notes || []).forEach(n => { n.x += amount; });
    (activeMapState.drawings || []).forEach(d => {
      const shiftPx = amount * g;
      if (d.type === "brush" && Array.isArray(d.points)) d.points.forEach(p => { p.x += shiftPx; });
      else if (d.type === "line" || d.type === "cone") { if (d.p1) d.p1.x += shiftPx; if (d.p2) d.p2.x += shiftPx; }
      else if (d.type === "rect") d.x += shiftPx;
      else if (d.type === "circle") d.cx += shiftPx;
    });
    (activeMapState.fogShapes || []).forEach(f => {
      const shiftPx = amount * g;
      if (f.type === "rect") f.x += shiftPx;
      else if (f.type === "poly" && Array.isArray(f.points)) f.points.forEach(p => { p.x += shiftPx; });
      else if (f.type === "brush" && Array.isArray(f.points)) f.points.forEach(p => { p.x += shiftPx; });
    });
    mapCamera.x -= amount * g * mapCamera.zoom;
    showStatus(`Grid expanded West (+${amount} columns). Content shifted.`);

  } else if (dir === "north") {
    activeMapState.gridRows = Math.min(250, (activeMapState.gridRows || 18) + amount);
    (activeMapState.tokens || []).forEach(t => { t.y += amount; });
    (activeMapState.notes || []).forEach(n => { n.y += amount; });
    (activeMapState.drawings || []).forEach(d => {
      const shiftPx = amount * g;
      if (d.type === "brush" && Array.isArray(d.points)) d.points.forEach(p => { p.y += shiftPx; });
      else if (d.type === "line" || d.type === "cone") { if (d.p1) d.p1.y += shiftPx; if (d.p2) d.p2.y += shiftPx; }
      else if (d.type === "rect") d.y += shiftPx;
      else if (d.type === "circle") d.cy += shiftPx;
    });
    (activeMapState.fogShapes || []).forEach(f => {
      const shiftPx = amount * g;
      if (f.type === "rect") f.y += shiftPx;
      else if (f.type === "poly" && Array.isArray(f.points)) f.points.forEach(p => { p.y += shiftPx; });
      else if (f.type === "brush" && Array.isArray(f.points)) f.points.forEach(p => { p.y += shiftPx; });
    });
    mapCamera.y -= amount * g * mapCamera.zoom;
    showStatus(`Grid expanded North (+${amount} rows). Content shifted.`);

  } else if (dir === "all") {
    expandMapGridDirection("west", Math.max(1, Math.round(amount / 2)));
    expandMapGridDirection("east", Math.max(1, Math.round(amount / 2)));
    expandMapGridDirection("north", Math.max(1, Math.round(amount / 2)));
    expandMapGridDirection("south", Math.max(1, Math.round(amount / 2)));
    return;
  }

  syncMapUiControlsFromState();
  triggerMapAutosave();
  resizeAndRenderOwlbearCanvas();
}

function initMapGridExpandListeners() {
  // Quick Expand / Shrink buttons in Bottom-Right Zoom Bar
  document.getElementById("vttQuickExpandGridBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    activeMapState.gridCols = Math.min(250, (activeMapState.gridCols || 26) + 4);
    activeMapState.gridRows = Math.min(250, (activeMapState.gridRows || 18) + 4);
    syncMapUiControlsFromState();
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
    showStatus(`Grid expanded to ${activeMapState.gridCols}×${activeMapState.gridRows}`);
  });

  document.getElementById("vttQuickShrinkGridBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    activeMapState.gridCols = Math.max(6, (activeMapState.gridCols || 26) - 2);
    activeMapState.gridRows = Math.max(6, (activeMapState.gridRows || 18) - 2);
    syncMapUiControlsFromState();
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
    showStatus(`Grid sized to ${activeMapState.gridCols}×${activeMapState.gridRows}`);
  });

  // Maps Drawer: +5 / -5 buttons for Cols and Rows
  document.getElementById("vttAdd5ColsBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    activeMapState.gridCols = Math.min(250, (activeMapState.gridCols || 26) + 5);
    syncMapUiControlsFromState();
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  document.getElementById("vttSub5ColsBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    activeMapState.gridCols = Math.max(6, (activeMapState.gridCols || 26) - 5);
    syncMapUiControlsFromState();
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  document.getElementById("vttAdd5RowsBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    activeMapState.gridRows = Math.min(250, (activeMapState.gridRows || 18) + 5);
    syncMapUiControlsFromState();
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  document.getElementById("vttSub5RowsBtn")?.addEventListener("click", () => {
    if (!activeMapState) return;
    activeMapState.gridRows = Math.max(6, (activeMapState.gridRows || 18) - 5);
    syncMapUiControlsFromState();
    triggerMapAutosave();
    resizeAndRenderOwlbearCanvas();
  });

  // Directional Expanders in Maps Drawer
  document.getElementById("vttExpandNorthBtn")?.addEventListener("click", () => expandMapGridDirection("north", 4));
  document.getElementById("vttExpandSouthBtn")?.addEventListener("click", () => expandMapGridDirection("south", 4));
  document.getElementById("vttExpandWestBtn")?.addEventListener("click", () => expandMapGridDirection("west", 4));
  document.getElementById("vttExpandEastBtn")?.addEventListener("click", () => expandMapGridDirection("east", 4));
  document.getElementById("vttExpandAllBtn")?.addEventListener("click", () => expandMapGridDirection("all", 4));
}

/* --------------------------------------------------------------------------
   KEYBOARD SHORTCUTS
   -------------------------------------------------------------------------- */

function initMapKeyboardShortcuts() {
  window.addEventListener("keydown", (e) => {
    // Ignore inside text inputs, textareas, selects, or contenteditable editors
    if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) || e.target.isContentEditable || e.target.closest?.('[contenteditable="true"]')) return;

    const tab = document.getElementById("tab-owlbear");
    if (!tab || !tab.classList.contains("active")) return;

    if (e.code === "Space" && !mapSpacePressed) {
      mapSpacePressed = true;
      const canvas = document.getElementById("owlbearMapCanvas");
      if (canvas) canvas.style.cursor = "grab";
    }

    if (e.key === "v" || e.key === "V") setMapActiveTool("select");
    else if (e.key === "h" || e.key === "H") setMapActiveTool("pan");
    else if (e.key === "f" || e.key === "F") setMapActiveTool("fog");
    else if (e.key === "d" || e.key === "D") setMapActiveTool("draw");
    else if (e.key === "m" || e.key === "M") setMapActiveTool("measure");
    else if (e.key === "p" || e.key === "P") setMapActiveTool("ping");
    else if (e.key === "t" || e.key === "T") setMapActiveTool("note");
    else if (e.key === "g" || e.key === "G") document.getElementById("vttToggleGridBtn")?.click();
    else if (e.key === "s" || e.key === "S") document.getElementById("vttToggleSnapBtn")?.click();
    else if (e.key === "0") document.getElementById("vttResetViewBtn")?.click();

    else if (e.key === "Delete" || e.key === "Backspace") {
      if (mapSelectedTokenId && activeMapState) {
        activeMapState.tokens = (activeMapState.tokens || []).filter(t => t.id !== mapSelectedTokenId);
        deselectAllMapObjects();
        triggerMapAutosave();
        resizeAndRenderOwlbearCanvas();
        updateMapActiveTokensList();
      } else if (mapSelectedNoteId && activeMapState) {
        activeMapState.notes = (activeMapState.notes || []).filter(n => n.id !== mapSelectedNoteId);
        deselectAllMapObjects();
        triggerMapAutosave();
        resizeAndRenderOwlbearCanvas();
      }
    } else if (e.key === "Escape") {
      deselectAllMapObjects();
      closeMapDrawer();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") {
      mapSpacePressed = false;
      const canvas = document.getElementById("owlbearMapCanvas");
      if (canvas) canvas.style.cursor = "";
    }
  });
}

/* --------------------------------------------------------------------------
   INITIALIZATION OF MAP VTT
   -------------------------------------------------------------------------- */

function initOwlbearVTT() {
  initMapLobbyListeners();
  initMapCanvasInteractionListeners();
  initMapTokenPopoverListeners();
  initMapNotePopoverListeners();
  initMapBottomDrawersListeners();
  initMapToolDockListeners();
  initMapGridExpandListeners();
  initMapKeyboardShortcuts();

  // Setup Drag-over drop onto Canvas
  const canvas = document.getElementById("owlbearMapCanvas");
  if (canvas) {
    canvas.addEventListener("dragover", (e) => e.preventDefault());
    canvas.addEventListener("drop", (e) => {
      e.preventDefault();
      try {
        const raw = e.dataTransfer.getData("application/json");
        if (raw) {
          const preset = JSON.parse(raw);
          const ptr = getMapCanvasPointer(e);
          const gx = Math.round(ptr.gridX);
          const gy = Math.round(ptr.gridY);
          if (activeMapState) {
            if (gx > (activeMapState.gridCols || 26) - 1) {
              activeMapState.gridCols = Math.min(250, gx + 2);
              syncMapUiControlsFromState();
            }
            if (gy > (activeMapState.gridRows || 18) - 1) {
              activeMapState.gridRows = Math.min(250, gy + 2);
              syncMapUiControlsFromState();
            }
          }
          spawnMapTokenFromPreset(preset, { x: gx, y: gy });
        }
      } catch (err) {}
    });
  }

  // Handle URL map param: ?map=CODE
  const urlParams = new URLSearchParams(window.location.search);
  const mapParam = urlParams.get("map");
  if (mapParam && mapParam.trim()) {
    openMapRoom(mapParam.trim().toUpperCase());
    if (typeof switchMainTab === "function") switchMainTab("tab-owlbear");
  } else {
    // Show lobby view by default
    showMapLobbyView();
  }

  // Resize listener
  window.addEventListener("resize", () => {
    const tab = document.getElementById("tab-owlbear");
    if (tab && tab.classList.contains("active") && activeMapRoomId) {
      resizeAndRenderOwlbearCanvas();
    }
  });
}


/* ==========================================================================
   TOP MENU COLLAPSE / RESTORE
   ========================================================================== */

const TOP_BAR_HIDDEN_KEY = "badman_topbar_hidden";

function setTopBarHidden(hidden, options = {}) {
  const { persist = true, moveFocus = false } = options;
  const isHidden = !!hidden;

  document.body.classList.toggle("top-bar-hidden", isHidden);

  const hideBtn = document.getElementById("hideTopBarBtn");
  const showBtn = document.getElementById("showTopBarBtn");
  if (hideBtn) hideBtn.setAttribute("aria-expanded", String(!isHidden));
  if (showBtn) {
    showBtn.setAttribute("aria-expanded", String(!isHidden));
    showBtn.tabIndex = isHidden ? 0 : -1;
  }

  if (persist) {
    try {
      localStorage.setItem(TOP_BAR_HIDDEN_KEY, isHidden ? "1" : "0");
    } catch (err) {}
  }

  if (moveFocus) {
    const target = isHidden ? showBtn : hideBtn;
    if (target) {
      requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }
  }
}

function initTopBarToggle() {
  const hideBtn = document.getElementById("hideTopBarBtn");
  const showBtn = document.getElementById("showTopBarBtn");
  if (!hideBtn || !showBtn) return;

  hideBtn.addEventListener("click", () => setTopBarHidden(true, { moveFocus: true }));
  showBtn.addEventListener("click", () => setTopBarHidden(false, { moveFocus: true }));

  let isHidden = false;
  try {
    isHidden = localStorage.getItem(TOP_BAR_HIDDEN_KEY) === "1";
  } catch (err) {}
  setTopBarHidden(isHidden, { persist: false });
}

/* ==========================================================================
   INITIALIZATION & URL INVITE LINK CHECK
   ========================================================================== */

detectOSAndSetShortcut();
applyTheme(localStorage.getItem(THEME_STORAGE_KEY) || "theme-nexus");
initTopBarToggle();
document.addEventListener("input", (e) => {
  if (e.target && e.target.id === "shareCodeInput") {
    e.target.value = (e.target.value || "").toUpperCase().replace(/\s+/g, "");
  }
});

const SHARE_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateShareCodeString() {
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += SHARE_CODE_CHARS[Math.floor(Math.random() * SHARE_CODE_CHARS.length)];
  }
  return code;
}

async function generateShareCode() {
  if (!db) {
    showStatus("Database unavailable. Cannot generate share code.");
    return;
  }
  try {
    saveSheet(true);
    const roster = getRoster();
    const charData = roster[activeCharId];
    if (!charData) {
      showStatus("No character data to share.");
      return;
    }

    let code = "";
    for (let attempt = 0; attempt < 12; attempt++) {
      code = generateShareCodeString();
      const snap = await db.collection("campaigns").doc("CODEX_SHARE").collection("chat").doc(code).get();
      if (!snap.exists) break;
      if (attempt === 11) {
        showStatus("Could not generate a unique share code. Try again.");
        return;
      }
    }

    await db.collection("campaigns").doc("CODEX_SHARE").collection("chat").doc(code).set({
      senderId: "share_code",
      senderName: "Share Code",
      isDM: false,
      type: "system",
      text: code,
      payload: { character: charData },
      timestamp: Date.now()
    });

    const valueEl = document.getElementById("shareCodeValue");
    if (valueEl) valueEl.textContent = code;
    document.getElementById("shareCodeModal")?.classList.add("open");
    showStatus("Share code generated!");
  } catch (err) {
    console.error("Share code generation failed:", err);
    showStatus("Failed to generate share code.");
  }
}

async function importFromShareCode() {
  const input = document.getElementById("shareCodeInput");
  const status = document.getElementById("shareCodeStatus");
  const btn = document.getElementById("importShareCodeBtn");
  const code = (input?.value || "").trim().toUpperCase().replace(/\s+/g, "");

  const setError = (message) => {
    if (status) {
      status.textContent = message;
      status.style.color = "var(--primary-red)";
    }
    showStatus(message);
  };

  if (!/^[A-Z0-9]{8}$/.test(code)) {
    setError("Enter a valid 8-character code.");
    return;
  }
  if (!db) {
    setError("Database unavailable. Cannot import.");
    return;
  }

  const originalText = btn ? btn.textContent : "Import Character";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Importing...";
  }
  if (status) {
    status.textContent = "Checking code...";
    status.style.color = "var(--text-muted)";
  }

  try {
    const snap = await db.collection("campaigns").doc("CODEX_SHARE").collection("chat").doc(code).get();
    if (!snap.exists) {
      throw new Error("Code not found");
    }

    const data = snap.data() || {};
    const charData = data?.payload?.character;
    if (!charData || typeof charData !== "object" || !charData.fields || typeof charData.fields !== "object") {
      throw new Error("Invalid character data");
    }

    const current = getRoster()[activeCharId];
    const importName = stripRichHtmlToPlainText(charData.name || charData.fields?.charName || "Character");
    const importCls = stripRichHtmlToPlainText(charData.fields?.charClass || "");
    const importLvl = charData.fields?.charLevel || 1;
    const previewCard = document.getElementById("shareCodePreviewCard");
    if (previewCard) {
      previewCard.innerHTML = `
        <div class="share-code-preview-head">
          <span>${escapeHtml(importName)}</span>
          <span>Lvl ${escapeHtml(String(importLvl))} ${escapeHtml(importCls)}</span>
        </div>
        <div class="share-code-preview-meta">
          <span>HP: ${escapeHtml(String(charData.fields?.maxHp || 10))}</span>
          <span>AC: ${escapeHtml(String(charData.fields?.ac || 10))}</span>
          <span>Spells: ${(charData.spells || []).length}</span>
          <span>Features: ${(charData.traits || []).length}</span>
        </div>
      `;
      previewCard.hidden = false;
    }

    if (current && (current.name || Object.keys(current.fields || {}).length > 0)) {
      const ok = await openConfirmModalAsync({
        title: "Import Share Code",
        message: `Import "${importName}" (Lvl ${importLvl} ${importCls || "Adventurer"}) onto a new character slot? Your existing characters stay safe in the roster.`,
        confirmLabel: "Import Character"
      });
      if (!ok) {
        if (status) {
          status.textContent = "Import cancelled.";
          status.style.color = "var(--text-muted)";
        }
        return;
      }
    }

    activeCharId = "char_" + Date.now();
    localStorage.setItem(ACTIVE_CHAR_ID_KEY, activeCharId);
    applyCharacterData(charData);
    saveSheet(false);
    renderCharList();

    if (status) {
      status.textContent = "Character imported successfully!";
      status.style.color = "var(--accent-gold)";
    }
    showStatus("Character imported!");
  } catch (err) {
    console.error("Share code import failed:", err);
    const message = err && err.message === "Code not found"
      ? "Share code not found."
      : (err && err.message === "Invalid character data"
        ? "Shared character data is invalid."
        : "Import failed. Please try again.");
    setError(message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText || "Import Character";
    }
  }
}


// Guided 8-step D&D 5e character creation wizard.
const WIZARD_STEPS = [
  { id: "concept", short: "Identity", title: "Identity & Level" },
  { id: "race", short: "Species", title: "Species & Subrace" },
  { id: "class", short: "Class & HP", title: "Class, Subclass & HP" },
  { id: "abilities", short: "Abilities", title: "Ability Scores" },
  { id: "background", short: "Skills", title: "Background & Proficiencies" },
  { id: "spells", short: "Spells", title: "Spellcasting & Grimoire" },
  { id: "equipment", short: "Gear & AC", title: "Equipment, Weapons & AC" },
  { id: "review", short: "Review", title: "Details & Final Review" }
];

const WIZ_D20_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="miter" aria-hidden="true"><polygon points="12 2 21 7 21 17 12 22 3 17 3 7"></polygon><polyline points="3 7 12 12 21 7"></polyline><line x1="12" y1="22" x2="12" y2="12"></line></svg>`;

const WIZARD_STAT_KEYS = ["str", "dex", "con", "int", "wis", "cha"];
const WIZARD_STAT_LABELS = { str: "STR", dex: "DEX", con: "CON", int: "INT", wis: "WIS", cha: "CHA" };
const WIZARD_XP_THRESHOLDS = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
const WIZARD_POINT_BUY_COSTS = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
const WIZARD_STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

const WIZARD_ALIGNMENTS = [
  "Lawful Good", "Neutral Good", "Chaotic Good",
  "Lawful Neutral", "True Neutral", "Chaotic Neutral",
  "Lawful Evil", "Neutral Evil", "Chaotic Evil", "Unaligned"
];

const WIZARD_SKILLS = [
  { key: "acro", label: "Acrobatics", stat: "dex" },
  { key: "anim", label: "Animal Handling", stat: "wis" },
  { key: "arca", label: "Arcana", stat: "int" },
  { key: "athl", label: "Athletics", stat: "str" },
  { key: "dec", label: "Deception", stat: "cha" },
  { key: "hist", label: "History", stat: "int" },
  { key: "ins", label: "Insight", stat: "wis" },
  { key: "intm", label: "Intimidation", stat: "cha" },
  { key: "inv", label: "Investigation", stat: "int" },
  { key: "med", label: "Medicine", stat: "wis" },
  { key: "nat", label: "Nature", stat: "int" },
  { key: "perc", label: "Perception", stat: "wis" },
  { key: "perf", label: "Performance", stat: "cha" },
  { key: "pers", label: "Persuasion", stat: "cha" },
  { key: "rel", label: "Religion", stat: "int" },
  { key: "slt", label: "Sleight of Hand", stat: "dex" },
  { key: "ste", label: "Stealth", stat: "dex" },
  { key: "surv", label: "Survival", stat: "wis" }
];

const WIZARD_PORTRAIT_PRESETS = [
  { id: "knight", label: "Vanguard", bg: "#1e293b", fg: "#f59e0b", svg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#1e293b'/><path d='M60 18 L94 32 V58 C94 82 78 96 60 104 C42 96 26 82 26 58 V32 Z' fill='#334155' stroke='#f59e0b' stroke-width='4'/><path d='M60 34 V86 M42 54 H78' stroke='#fbbf24' stroke-width='5' stroke-linecap='round'/></svg>" },
  { id: "arcane", label: "Arcanist", bg: "#1e1b4b", fg: "#a78bfa", svg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#1e1b4b'/><circle cx='60' cy='60' r='36' fill='none' stroke='#a78bfa' stroke-width='3.5' stroke-dasharray='8 5'/><polygon points='60,24 70,50 96,60 70,70 60,96 50,70 24,60 50,50' fill='#c4b5fd' stroke='#f59e0b' stroke-width='2.5'/></svg>" },
  { id: "ranger", label: "Pathfinder", bg: "#064e3b", fg: "#34d399", svg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#064e3b'/><path d='M32 88 C32 48 64 26 92 28 C90 56 68 88 32 88 Z' fill='#059669' stroke='#a7f3d0' stroke-width='3.5'/><path d='M32 88 L82 38' stroke='#ecfdf5' stroke-width='3.5' stroke-linecap='round'/></svg>" },
  { id: "rogue", label: "Shadow", bg: "#18181b", fg: "#f43f5e", svg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#18181b'/><path d='M86 24 L46 64 L56 74 L96 34 Z' fill='#e2e8f0' stroke='#f43f5e' stroke-width='2.5'/><path d='M42 68 L28 82 L38 92 L52 78 Z' fill='#f43f5e'/><circle cx='35' cy='85' r='3' fill='#fde047'/></svg>" },
  { id: "cleric", label: "Dawnbringer", bg: "#451a03", fg: "#fde047", svg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#451a03'/><circle cx='60' cy='60' r='22' fill='#f59e0b' stroke='#fef08a' stroke-width='4'/><g stroke='#fde047' stroke-width='4' stroke-linecap='round'><line x1='60' y1='16' x2='60' y2='30'/><line x1='60' y1='90' x2='60' y2='104'/><line x1='16' y1='60' x2='30' y2='60'/><line x1='90' y1='60' x2='104' y2='60'/><line x1='29' y1='29' x2='39' y2='39'/><line x1='81' y1='81' x2='91' y2='91'/><line x1='91' y1='29' x2='81' y2='39'/><line x1='39' y1='81' x2='29' y2='91'/></g></svg>" },
  { id: "dragon", label: "Wyrmblood", bg: "#450a0a", fg: "#fb923c", svg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#450a0a'/><path d='M60 20 C78 40 94 56 88 78 C84 94 72 100 60 100 C48 100 36 94 32 78 C26 56 42 40 60 20 Z' fill='#dc2626' stroke='#fbbf24' stroke-width='3.5'/><path d='M60 44 C70 58 74 70 68 82 C65 88 55 88 52 82 C46 70 50 58 60 44 Z' fill='#fbbf24'/></svg>" }
];

const WIZARD_RACE_PROFILES = {
  Dragonborn: {
    size: "Medium", speed: 30, senses: "", resistances: "Draconic Ancestry Element",
    languages: ["Common", "Draconic"], profs: [], skills: [],
    classicAsi: { str: 2, cha: 1 },
    traits: [
      { name: "Draconic Ancestry", desc: "Choose a dragon type. Your breath weapon and damage resistance are determined by your ancestry." },
      { name: "Breath Weapon", maxUses: 1, restType: "short", desc: "Use your action to exhale destructive energy (2d6 at 1st level, 3d6 at 6th, 4d6 at 11th, 5d6 at 16th; DC 8 + CON mod + Prof)." },
      { name: "Damage Resistance", desc: "You have resistance to the damage type associated with your draconic ancestry." }
    ]
  },
  Dwarf: {
    size: "Medium", speed: 25, senses: "Darkvision 60 ft.", resistances: "Poison",
    languages: ["Common", "Dwarvish"], profs: ["Battleaxe", "Handaxe", "Light Hammer", "Warhammer", "Smith's/Brewer's/Mason's Tools (choice)"], skills: [],
    classicAsi: { con: 2, wis: 1 },
    traits: [
      { name: "Darkvision (60 ft.)", desc: "You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light." },
      { name: "Dwarven Resilience", desc: "Advantage on saving throws against poison, and resistance against poison damage." },
      { name: "Stonecunning", desc: "Whenever you make an Intelligence (History) check related to the origin of stonework, add double your proficiency bonus." }
    ],
    subraceExtras: {
      "Hill Dwarf": { hpPerLevel: 1, traits: [{ name: "Dwarven Toughness", desc: "Your hit point maximum increases by 1, and it increases by 1 every time you gain a level." }] },
      "Mountain Dwarf": { profs: ["Light Armor", "Medium Armor"], classicAsi: { str: 2, con: 2 }, traits: [{ name: "Dwarven Armor Training", desc: "You have proficiency with light and medium armor." }] },
      "Duergar": { senses: "Superior Darkvision 120 ft.", traits: [{ name: "Duergar Resilience", desc: "Advantage on saving throws against illusions, being charmed, or paralyzed." }] }
    }
  },
  Elf: {
    size: "Medium", speed: 30, senses: "Darkvision 60 ft.", resistances: "Charmed (Adv), Immune to Magical Sleep",
    languages: ["Common", "Elvish"], profs: [], skills: ["perc"],
    classicAsi: { dex: 2, int: 1 },
    traits: [
      { name: "Darkvision (60 ft.)", desc: "You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light." },
      { name: "Fey Ancestry", desc: "Advantage on saving throws against being charmed, and magic can't put you to sleep." },
      { name: "Trance", desc: "Elves don't need to sleep. Instead, meditate deeply for 4 hours a day to gain the same benefit as an 8-hour sleep." }
    ],
    subraceExtras: {
      "High Elf": { profs: ["Longsword", "Shortsword", "Shortbow", "Longbow"], languages: ["1 Extra Language"], traits: [{ name: "High Elf Cantrip", desc: "You know one cantrip of your choice from the wizard spell list (Intelligence is your spellcasting ability for it)." }] },
      "Wood Elf": { speed: 35, profs: ["Longsword", "Shortsword", "Shortbow", "Longbow"], traits: [{ name: "Fleet of Foot", desc: "Your base walking speed increases to 35 feet." }, { name: "Mask of the Wild", desc: "You can attempt to hide even when only lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena." }] },
      "Dark Elf (Drow)": { senses: "Superior Darkvision 120 ft.", profs: ["Rapier", "Shortsword", "Hand Crossbow"], traits: [{ name: "Drow Magic", desc: "You know the Dancing Lights cantrip. At 3rd level you can cast Faerie Fire 1/LR; at 5th level Darkness 1/LR (CHA)." }, { name: "Sunlight Sensitivity", desc: "Disadvantage on attack rolls and sight-based Perception checks in direct sunlight." }] }
    }
  },
  Gnome: {
    size: "Small", speed: 25, senses: "Darkvision 60 ft.", resistances: "Adv on INT/WIS/CHA saves vs Magic",
    languages: ["Common", "Gnomish"], profs: [], skills: [],
    classicAsi: { int: 2, dex: 1 },
    traits: [
      { name: "Darkvision (60 ft.)", desc: "You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light." },
      { name: "Gnome Cunning", desc: "You have advantage on all Intelligence, Wisdom, and Charisma saving throws against magic." }
    ],
    subraceExtras: {
      "Rock Gnome": { profs: ["Tinker's Tools"], traits: [{ name: "Artificer's Lore & Tinker", desc: "Double proficiency on History checks related to magic items/alchemical objects/technological devices; construct tiny clockwork devices." }] },
      "Forest Gnome": { traits: [{ name: "Natural Illusionist", desc: "You know the Minor Illusion cantrip (INT)." }, { name: "Speak with Small Beasts", desc: "Communicate simple ideas with Small or smaller beasts." }] }
    }
  },
  "Half-Elf": {
    size: "Medium", speed: 30, senses: "Darkvision 60 ft.", resistances: "Charmed (Adv), Immune to Magical Sleep",
    languages: ["Common", "Elvish", "1 Extra Language"], profs: [], skills: [], bonusSkillPicks: 2,
    classicAsi: { cha: 2, dex: 1, con: 1 },
    traits: [
      { name: "Darkvision (60 ft.)", desc: "You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light." },
      { name: "Fey Ancestry", desc: "Advantage on saving throws against being charmed, and magic can't put you to sleep." },
      { name: "Skill Versatility", desc: "You gain proficiency in two skills of your choice." }
    ]
  },
  "Half-Orc": {
    size: "Medium", speed: 30, senses: "Darkvision 60 ft.", resistances: "",
    languages: ["Common", "Orc"], profs: [], skills: ["intm"],
    classicAsi: { str: 2, con: 1 },
    traits: [
      { name: "Darkvision (60 ft.)", desc: "You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light." },
      { name: "Relentless Endurance", maxUses: 1, restType: "long", desc: "When reduced to 0 HP but not killed outright, drop to 1 HP instead (1/Long Rest)." },
      { name: "Savage Attacks", desc: "When you score a critical hit with a melee weapon attack, roll one of the weapon's damage dice one additional time and add it to the extra damage." }
    ]
  },
  Halfling: {
    size: "Small", speed: 25, senses: "", resistances: "Frightened (Adv)",
    languages: ["Common", "Halfling"], profs: [], skills: [],
    classicAsi: { dex: 2, cha: 1 },
    traits: [
      { name: "Lucky", desc: "When you roll a 1 on an attack roll, ability check, or saving throw, you can reroll the die and must use the new roll." },
      { name: "Brave", desc: "You have advantage on saving throws against being frightened." },
      { name: "Halfling Nimbleness", desc: "You can move through the space of any creature that is of a size larger than yours." }
    ],
    subraceExtras: {
      "Lightfoot Halfling": { traits: [{ name: "Naturally Stealthy", desc: "You can attempt to hide even when obscured only by a creature at least one size larger than you." }] },
      "Stout Halfling": { resistances: "Frightened (Adv), Poison", traits: [{ name: "Stout Resilience", desc: "Advantage on saving throws against poison, and resistance against poison damage." }] }
    }
  },
  Human: {
    size: "Medium", speed: 30, senses: "", resistances: "",
    languages: ["Common", "1 Extra Language"], profs: [], skills: [],
    classicAsi: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 },
    traits: [
      { name: "Versatile Heritage", desc: "Humans adapt rapidly to every calling and culture across the realms." }
    ],
    subraceExtras: {
      "Variant Human": {
        bonusSkillPicks: 1,
        classicAsi: { str: 1, con: 1 },
        traits: [
          { name: "Bonus Feat (Variant Human)", desc: "You gain one feat of your choice at 1st level." },
          { name: "Bonus Skill", desc: "You gain proficiency in one skill of your choice." }
        ]
      }
    }
  },
  Tiefling: {
    size: "Medium", speed: 30, senses: "Darkvision 60 ft.", resistances: "Fire",
    languages: ["Common", "Infernal"], profs: [], skills: [],
    classicAsi: { cha: 2, int: 1 },
    traits: [
      { name: "Darkvision (60 ft.)", desc: "You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light." },
      { name: "Hellish Resistance", desc: "You have resistance to fire damage." },
      { name: "Infernal Legacy", desc: "You know the Thaumaturgy cantrip. At 3rd level cast Hellish Rebuke (2nd-level) 1/LR; at 5th level cast Darkness 1/LR (CHA)." }
    ]
  },
  Aasimar: {
    size: "Medium", speed: 30, senses: "Darkvision 60 ft.", resistances: "Necrotic, Radiant",
    languages: ["Common", "Celestial"], profs: [], skills: [],
    classicAsi: { cha: 2, wis: 1 },
    traits: [
      { name: "Darkvision (60 ft.)", desc: "You can see in dim light within 60 feet as if it were bright light." },
      { name: "Celestial Resistance", desc: "You have resistance to necrotic damage and radiant damage." },
      { name: "Healing Hands", maxUses: 1, restType: "long", desc: "As an action, touch a creature and restore HP equal to your level (1/Long Rest)." },
      { name: "Light Bearer", desc: "You know the Light cantrip (CHA)." }
    ]
  },
  Genasi: {
    size: "Medium", speed: 30, senses: "", resistances: "Elemental Affinity",
    languages: ["Common", "Primordial"], profs: [], skills: [],
    classicAsi: { con: 2, dex: 1 },
    traits: [
      { name: "Elemental Legacy", desc: "You inherit elemental magic and resilience tied to your genie lineage." }
    ]
  },
  Goliath: {
    size: "Medium", speed: 30, senses: "", resistances: "Cold",
    languages: ["Common", "Giant"], profs: [], skills: ["athl"],
    classicAsi: { str: 2, con: 1 },
    traits: [
      { name: "Stone's Endurance", maxUses: 1, restType: "short", desc: "Reaction: reduce damage taken by 1d12 + CON modifier (1/Short Rest)." },
      { name: "Powerful Build", desc: "Count as one size larger when determining carrying capacity and push/drag/lift weight." },
      { name: "Mountain Born", desc: "Resistance to cold damage and acclimated to high altitude." }
    ]
  },
  Tabaxi: {
    size: "Medium", speed: 30, senses: "Darkvision 60 ft.", resistances: "",
    languages: ["Common", "1 Extra Language"], profs: [], skills: ["perc", "ste"],
    classicAsi: { dex: 2, cha: 1 },
    traits: [
      { name: "Feline Agility", desc: "Double your speed until the end of your turn; recharges when you move 0 feet on one of your turns." },
      { name: "Cat's Claws", desc: "Climbing speed of 20 ft., and unarmed strikes deal 1d4 + STR slashing damage." }
    ]
  },
  Tortle: {
    size: "Medium", speed: 30, senses: "", resistances: "",
    languages: ["Common", "Aquan"], profs: [], skills: ["surv"],
    naturalAc: 17,
    classicAsi: { str: 2, wis: 1 },
    traits: [
      { name: "Natural Armor", desc: "Your shell provides a base AC of 17 (DEX modifier doesn't affect this number; shields still apply)." },
      { name: "Hold Breath", desc: "You can hold your breath for up to 1 hour." },
      { name: "Shell Defense", desc: "Withdraw into your shell as an action for +4 AC and advantage on STR/CON saves." }
    ]
  },
  Kenku: {
    size: "Medium", speed: 30, senses: "", resistances: "",
    languages: ["Common", "Auran"], profs: [], skills: ["ste", "dec"],
    classicAsi: { dex: 2, wis: 1 },
    traits: [
      { name: "Expert Forgery & Mimicry", desc: "Advantage on checks to produce forgeries/duplicates; accurately mimic sounds and voices you have heard." }
    ]
  },
  Firbolg: {
    size: "Medium", speed: 30, senses: "", resistances: "",
    languages: ["Common", "Elvish", "Giant"], profs: [], skills: [],
    classicAsi: { wis: 2, str: 1 },
    traits: [
      { name: "Firbolg Magic", maxUses: 1, restType: "short", desc: "Cast Detect Magic and Disguise Self 1/Short Rest." },
      { name: "Hidden Step", maxUses: 1, restType: "short", desc: "Bonus action: magically turn invisible until the start of your next turn or until you attack/cast." },
      { name: "Powerful Build", desc: "Count as one size larger when determining carrying capacity." }
    ]
  },
  Changeling: {
    size: "Medium", speed: 30, senses: "", resistances: "",
    languages: ["Common", "2 Extra Languages"], profs: [], skills: ["dec", "ins"],
    classicAsi: { cha: 2, dex: 1 },
    traits: [
      { name: "Shapechanger", desc: "As an action, change your appearance and voice to any humanoid form you have seen." }
    ]
  },
  Warforged: {
    size: "Medium", speed: 30, senses: "", resistances: "Poison (Adv & Resistance), Immune to Disease",
    languages: ["Common", "1 Extra Language"], profs: ["1 Tool Proficiency"], skills: [], bonusSkillPicks: 1,
    acBonus: 1,
    classicAsi: { con: 2, str: 1 },
    traits: [
      { name: "Constructed Resilience", desc: "Advantage on saves vs poison, resistance to poison damage, immune to disease, no need to eat/drink/breathe/sleep." },
      { name: "Integrated Protection", desc: "Gain a +1 bonus to Armor Class; armor can be integrated directly into your body." }
    ]
  }
};

const WIZARD_CLASS_PROFILES = {
  Barbarian: {
    hitDie: 12, saves: ["str", "con"], spellAbility: "", casterRole: "none",
    subclassLevel: 3, subclasses: ["Path of the Berserker", "Path of the Totem Warrior", "Path of the Zealot", "Path of the Ancestral Guardian", "Path of Wild Magic"],
    armorProfs: ["Light Armor", "Medium Armor", "Shields"], weaponProfs: ["Simple Weapons", "Martial Weapons"], toolProfs: [],
    skillCount: 2, skillChoices: ["anim", "athl", "intm", "nat", "perc", "surv"],
    recOrder: ["str", "con", "dex", "wis", "cha", "int"],
    goldDice: "2d4", goldMult: 10, goldAvg: 50,
    resource: (lvl) => ({ name: "Rages", max: lvl >= 20 ? 99 : lvl >= 17 ? 6 : lvl >= 12 ? 5 : lvl >= 6 ? 4 : lvl >= 3 ? 3 : 2, restType: "long" }),
    features: [
      { lvl: 1, name: "Rage", desc: "Bonus action: gain advantage on STR checks/saves, bonus melee STR damage (+2/+3/+4), and resistance to bludgeoning, piercing, and slashing damage." },
      { lvl: 1, name: "Unarmored Defense (Barbarian)", desc: "While not wearing armor, your AC equals 10 + DEX modifier + CON modifier (shields still apply)." },
      { lvl: 2, name: "Reckless Attack", desc: "Gain advantage on melee STR attacks this turn, but attacks against you have advantage until your next turn." },
      { lvl: 2, name: "Danger Sense", desc: "Advantage on DEX saving throws against effects you can see, such as traps and spells." },
      { lvl: 5, name: "Extra Attack", desc: "You can attack twice, instead of once, whenever you take the Attack action on your turn." },
      { lvl: 5, name: "Fast Movement", desc: "Your speed increases by 10 feet while you aren't wearing heavy armor." }
    ],
    starterArmor: "unarmored_barb", starterShield: false,
    starterWeapons: [
      { name: "Greataxe", ability: "str", prof: true, dmg: "1d12", type: "Slashing", notes: "Heavy, Two-Handed", weight: 7 },
      { name: "Handaxe (x2)", ability: "str", prof: true, dmg: "1d6", type: "Slashing", notes: "Light, Thrown (20/60)", weight: 4 },
      { name: "Javelin (x4)", ability: "str", prof: true, dmg: "1d6", type: "Piercing", notes: "Thrown (30/120)", weight: 8 }
    ],
    starterPack: "Explorer's Pack"
  },
  Bard: {
    hitDie: 8, saves: ["dex", "cha"], spellAbility: "CHA", casterRole: "full",
    subclassLevel: 3, subclasses: ["College of Lore", "College of Valor", "College of Eloquence", "College of Glamour", "College of Swords"],
    armorProfs: ["Light Armor"], weaponProfs: ["Simple Weapons", "Hand Crossbows", "Longswords", "Rapiers", "Shortswords"], toolProfs: ["3 Musical Instruments"],
    skillCount: 3, skillChoices: WIZARD_SKILLS.map((s) => s.key),
    expertiseCount: (lvl) => (lvl >= 10 ? 4 : lvl >= 3 ? 2 : 0),
    recOrder: ["cha", "dex", "con", "wis", "int", "str"],
    goldDice: "5d4", goldMult: 10, goldAvg: 125,
    cantripsKnown: (lvl) => (lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2),
    spellsKnown: (lvl) => [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22][Math.min(19, lvl - 1)],
    resource: (lvl, mods) => ({ name: "Bardic Inspiration", max: Math.max(1, mods.cha || 1), restType: lvl >= 5 ? "short" : "long" }),
    features: [
      { lvl: 1, name: "Bardic Inspiration", desc: "Bonus action: grant an ally within 60 ft. an Inspiration die (d6 at 1st, d8 at 5th, d10 at 10th, d12 at 15th)." },
      { lvl: 1, name: "Spellcasting (Bard)", desc: "Charisma-based arcane spellcasting; musical instrument as spellcasting focus." },
      { lvl: 2, name: "Jack of All Trades", desc: "Add half your proficiency bonus (rounded down) to any ability check you make that doesn't already include your proficiency bonus." },
      { lvl: 2, name: "Song of Rest", desc: "During a short rest, allies who spend Hit Dice regain extra HP (1d6 at 2nd, 1d8 at 9th, 1d10 at 13th, 1d12 at 17th)." },
      { lvl: 3, name: "Expertise", desc: "Double your proficiency bonus for two chosen skill proficiencies (two more at 10th level)." }
    ],
    starterArmor: "leather", starterShield: false,
    starterWeapons: [
      { name: "Rapier", ability: "finesse", prof: true, dmg: "1d8", type: "Piercing", notes: "Finesse", weight: 2 },
      { name: "Dagger", ability: "finesse", prof: true, dmg: "1d4", type: "Piercing", notes: "Finesse, Light, Thrown (20/60)", weight: 1 }
    ],
    starterPack: "Diplomat's Pack",
    extraGear: [{ name: "Lute (Musical Instrument)", qty: 1, weight: 2, equipped: true }]
  },
  Cleric: {
    hitDie: 8, saves: ["wis", "cha"], spellAbility: "WIS", casterRole: "full",
    subclassLevel: 1, subclasses: ["Life Domain", "Light Domain", "Tempest Domain", "Trickery Domain", "War Domain", "Grave Domain", "Twilight Domain"],
    armorProfs: ["Light Armor", "Medium Armor", "Shields"], weaponProfs: ["Simple Weapons"], toolProfs: [],
    skillCount: 2, skillChoices: ["hist", "ins", "med", "pers", "rel"],
    recOrder: ["wis", "con", "str", "dex", "cha", "int"],
    goldDice: "5d4", goldMult: 10, goldAvg: 125,
    cantripsKnown: (lvl) => (lvl >= 10 ? 5 : lvl >= 4 ? 4 : 3),
    preparedFormula: (lvl, mods) => Math.max(1, lvl + (mods.wis || 0)),
    resource: (lvl) => ({ name: "Channel Divinity", max: lvl >= 18 ? 3 : lvl >= 6 ? 2 : lvl >= 2 ? 1 : 0, restType: "short" }),
    features: [
      { lvl: 1, name: "Spellcasting (Cleric)", desc: "Wisdom-based divine spellcasting. Prepare WIS mod + Cleric level spells daily; Ritual Casting." },
      { lvl: 1, name: "Divine Domain", desc: "Gain domain spells and features tied to your chosen deity's domain." },
      { lvl: 2, name: "Channel Divinity: Turn Undead", desc: "Action: present holy symbol; undead within 30 ft. must make a WIS save or be turned for 1 minute." },
      { lvl: 5, name: "Destroy Undead", desc: "Turned undead of CR 1/2 or lower are instantly destroyed (scales at higher levels)." }
    ],
    starterArmor: "scale_mail", starterShield: true,
    starterWeapons: [
      { name: "Mace", ability: "str", prof: true, dmg: "1d6", type: "Bludgeoning", notes: "Simple Melee", weight: 4 },
      { name: "Light Crossbow", ability: "dex", prof: true, dmg: "1d8", type: "Piercing", notes: "Ammunition (80/320), Loading, Two-Handed", weight: 5, ammoName: "Crossbow Bolts", ammoQty: 20 }
    ],
    starterPack: "Priest's Pack",
    extraGear: [{ name: "Holy Symbol", qty: 1, weight: 1, equipped: true }]
  },
  Druid: {
    hitDie: 8, saves: ["int", "wis"], spellAbility: "WIS", casterRole: "full",
    subclassLevel: 2, subclasses: ["Circle of the Land", "Circle of the Moon", "Circle of Stars", "Circle of Wildfire", "Circle of Spores"],
    armorProfs: ["Light Armor", "Medium Armor (nonmetal)", "Shields (nonmetal)"], weaponProfs: ["Clubs", "Daggers", "Darts", "Javelins", "Maces", "Quarterstaffs", "Scimitars", "Sickles", "Slings", "Spears"], toolProfs: ["Herbalism Kit"],
    skillCount: 2, skillChoices: ["arca", "anim", "ins", "med", "nat", "perc", "rel", "surv"],
    recOrder: ["wis", "con", "dex", "int", "cha", "str"],
    goldDice: "2d4", goldMult: 10, goldAvg: 50,
    cantripsKnown: (lvl) => (lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2),
    preparedFormula: (lvl, mods) => Math.max(1, lvl + (mods.wis || 0)),
    resource: (lvl) => ({ name: "Wild Shape", max: lvl >= 2 ? 2 : 0, restType: "short" }),
    features: [
      { lvl: 1, name: "Druidic", desc: "You know Druidic, the secret language of druids." },
      { lvl: 1, name: "Spellcasting (Druid)", desc: "Wisdom-based primal spellcasting. Prepare WIS mod + Druid level spells daily; Ritual Casting." },
      { lvl: 2, name: "Wild Shape", desc: "Magically assume the shape of a beast you have seen before (2/Short Rest)." }
    ],
    starterArmor: "leather", starterShield: true,
    starterWeapons: [
      { name: "Scimitar", ability: "finesse", prof: true, dmg: "1d6", type: "Slashing", notes: "Finesse, Light", weight: 3 },
      { name: "Quarterstaff", ability: "str", prof: true, dmg: "1d6", type: "Bludgeoning", notes: "Versatile (1d8), Druidic Focus", weight: 4 }
    ],
    starterPack: "Explorer's Pack",
    extraGear: [{ name: "Druidic Focus (Totem/Staff)", qty: 1, weight: 1, equipped: true }]
  },
  Fighter: {
    hitDie: 10, saves: ["str", "con"], spellAbility: "", casterRole: "none",
    subclassLevel: 3, subclasses: ["Champion", "Battle Master", "Eldritch Knight", "Echo Knight", "Rune Knight", "Samurai"],
    armorProfs: ["All Armor", "Shields"], weaponProfs: ["Simple Weapons", "Martial Weapons"], toolProfs: [],
    skillCount: 2, skillChoices: ["acro", "anim", "athl", "hist", "ins", "intm", "perc", "surv"],
    recOrder: ["str", "con", "dex", "wis", "cha", "int"],
    goldDice: "5d4", goldMult: 10, goldAvg: 125,
    resource: (lvl) => ({ name: "Action Surge", max: lvl >= 17 ? 2 : lvl >= 2 ? 1 : 0, restType: "short" }),
    features: [
      { lvl: 1, name: "Fighting Style", desc: "Adopt a specialized martial fighting style (Defense, Dueling, Great Weapon Fighting, Archery, Protection, or Two-Weapon Fighting)." },
      { lvl: 1, name: "Second Wind", maxUses: 1, restType: "short", desc: "Bonus action: regain hit points equal to 1d10 + your Fighter level (1/Short Rest)." },
      { lvl: 2, name: "Action Surge", desc: "On your turn, take one additional action on top of your regular action and possible bonus action (1/Short Rest)." },
      { lvl: 5, name: "Extra Attack", desc: "Attack twice whenever you take the Attack action (three times at 11th, four times at 20th)." }
    ],
    starterArmor: "chain_mail", starterShield: true,
    starterWeapons: [
      { name: "Longsword", ability: "str", prof: true, dmg: "1d8", type: "Slashing", notes: "Versatile (1d10)", weight: 3 },
      { name: "Light Crossbow", ability: "dex", prof: true, dmg: "1d8", type: "Piercing", notes: "Ammunition (80/320), Loading", weight: 5, ammoName: "Crossbow Bolts", ammoQty: 20 }
    ],
    starterPack: "Dungeoneer's Pack"
  },
  Monk: {
    hitDie: 8, saves: ["str", "dex"], spellAbility: "", casterRole: "none",
    subclassLevel: 3, subclasses: ["Way of the Open Hand", "Way of Shadow", "Way of Mercy", "Way of the Astral Self", "Way of the Kensei"],
    armorProfs: [], weaponProfs: ["Simple Weapons", "Shortswords"], toolProfs: ["1 Artisan's Tool or Musical Instrument"],
    skillCount: 2, skillChoices: ["acro", "athl", "hist", "ins", "rel", "ste"],
    recOrder: ["dex", "wis", "con", "str", "int", "cha"],
    goldDice: "5d4", goldMult: 1, goldAvg: 12,
    resource: (lvl) => ({ name: "Ki Points", max: lvl >= 2 ? lvl : 0, restType: "short" }),
    features: [
      { lvl: 1, name: "Unarmored Defense (Monk)", desc: "While wearing no armor and not wielding a shield, your AC equals 10 + DEX modifier + WIS modifier." },
      { lvl: 1, name: "Martial Arts", desc: "Use DEX for unarmed strikes and monk weapons; Martial Arts die starts at 1d4 (1d6 at 5th, 1d8 at 11th, 1d10 at 17th); bonus action unarmed strike." },
      { lvl: 2, name: "Ki", desc: "Spend Ki points for Flurry of Blows, Patient Defense, and Step of the Wind (recharges on Short Rest)." },
      { lvl: 2, name: "Unarmored Movement", desc: "Your speed increases by +10 ft. while not wearing armor or wielding a shield (scales with level)." },
      { lvl: 5, name: "Extra Attack & Stunning Strike", desc: "Attack twice per Attack action; spend 1 Ki on a hit to force a CON save or stun the target." }
    ],
    starterArmor: "unarmored_monk", starterShield: false,
    starterWeapons: [
      { name: "Shortsword", ability: "finesse", prof: true, dmg: "1d6", type: "Piercing", notes: "Finesse, Light, Monk Weapon", weight: 2 },
      { name: "Unarmed Strike", ability: "finesse", prof: true, dmg: "1d4", type: "Bludgeoning", notes: "Martial Arts", weight: 0 },
      { name: "Dart (x10)", ability: "dex", prof: true, dmg: "1d4", type: "Piercing", notes: "Finesse, Thrown (20/60)", weight: 2.5 }
    ],
    starterPack: "Explorer's Pack"
  },
  Paladin: {
    hitDie: 10, saves: ["wis", "cha"], spellAbility: "CHA", casterRole: "half",
    subclassLevel: 3, subclasses: ["Oath of Devotion", "Oath of Vengeance", "Oath of the Ancients", "Oath of Conquest", "Oath of Glory"],
    armorProfs: ["All Armor", "Shields"], weaponProfs: ["Simple Weapons", "Martial Weapons"], toolProfs: [],
    skillCount: 2, skillChoices: ["athl", "ins", "intm", "med", "pers", "rel"],
    recOrder: ["str", "cha", "con", "wis", "dex", "int"],
    goldDice: "5d4", goldMult: 10, goldAvg: 125,
    preparedFormula: (lvl, mods) => (lvl >= 2 ? Math.max(1, Math.floor(lvl / 2) + (mods.cha || 0)) : 0),
    resource: (lvl) => ({ name: "Lay on Hands Pool", max: lvl * 5, restType: "long" }),
    features: [
      { lvl: 1, name: "Divine Sense", desc: "Action: detect the location of any celestial, fiend, or undead within 60 feet (1 + CHA mod / Long Rest)." },
      { lvl: 1, name: "Lay on Hands", desc: "Healing pool equal to Paladin level × 5 HP. Touch a creature to restore HP or spend 5 HP to cure disease/poison." },
      { lvl: 2, name: "Divine Smite", desc: "When you hit with a melee weapon attack, expend a spell slot to deal +2d8 radiant damage (+1d8 per slot level above 1st, +1d8 vs undead/fiend)." },
      { lvl: 2, name: "Fighting Style & Spellcasting", desc: "Adopt a fighting style and prepare CHA mod + half Paladin level spells." },
      { lvl: 5, name: "Extra Attack", desc: "Attack twice whenever you take the Attack action on your turn." },
      { lvl: 6, name: "Aura of Protection", desc: "You and friendly creatures within 10 feet add your CHA modifier (min +1) to all saving throws." }
    ],
    starterArmor: "chain_mail", starterShield: true,
    starterWeapons: [
      { name: "Longsword", ability: "str", prof: true, dmg: "1d8", type: "Slashing", notes: "Versatile (1d10)", weight: 3 },
      { name: "Javelin (x5)", ability: "str", prof: true, dmg: "1d6", type: "Piercing", notes: "Thrown (30/120)", weight: 10 }
    ],
    starterPack: "Priest's Pack",
    extraGear: [{ name: "Holy Symbol", qty: 1, weight: 1, equipped: true }]
  },
  Ranger: {
    hitDie: 10, saves: ["str", "dex"], spellAbility: "WIS", casterRole: "half",
    subclassLevel: 3, subclasses: ["Hunter", "Gloom Stalker", "Beast Master", "Fey Wanderer", "Swarmkeeper"],
    armorProfs: ["Light Armor", "Medium Armor", "Shields"], weaponProfs: ["Simple Weapons", "Martial Weapons"], toolProfs: [],
    skillCount: 3, skillChoices: ["anim", "athl", "ins", "inv", "nat", "perc", "ste", "surv"],
    recOrder: ["dex", "wis", "con", "str", "int", "cha"],
    goldDice: "5d4", goldMult: 10, goldAvg: 125,
    spellsKnown: (lvl) => (lvl < 2 ? 0 : [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11][Math.min(19, lvl - 1)]),
    resource: () => ({ name: "", max: 0, restType: "long" }),
    features: [
      { lvl: 1, name: "Favored Enemy / Favored Foe", desc: "Track and study chosen enemies with precision, gaining bonus insight or mark damage." },
      { lvl: 1, name: "Natural Explorer / Deft Explorer", desc: "Mastery of wilderness travel, foraging, tracking, and Canny expertise." },
      { lvl: 2, name: "Fighting Style & Spellcasting", desc: "Adopt a fighting style (Archery, Two-Weapon Fighting, Defense, Dueling) and cast Wisdom-based Ranger spells." },
      { lvl: 5, name: "Extra Attack", desc: "Attack twice whenever you take the Attack action on your turn." }
    ],
    starterArmor: "scale_mail", starterShield: false,
    starterWeapons: [
      { name: "Longbow", ability: "dex", prof: true, dmg: "1d8", type: "Piercing", notes: "Ammunition (150/600), Heavy, Two-Handed", weight: 2, ammoName: "Arrows", ammoQty: 20 },
      { name: "Shortsword (x2)", ability: "finesse", prof: true, dmg: "1d6", type: "Piercing", notes: "Finesse, Light", weight: 4 }
    ],
    starterPack: "Explorer's Pack"
  },
  Rogue: {
    hitDie: 8, saves: ["dex", "int"], spellAbility: "", casterRole: "none",
    subclassLevel: 3, subclasses: ["Thief", "Assassin", "Arcane Trickster", "Swashbuckler", "Soulknife", "Phantom"],
    armorProfs: ["Light Armor"], weaponProfs: ["Simple Weapons", "Hand Crossbows", "Longswords", "Rapiers", "Shortswords"], toolProfs: ["Thieves' Tools"],
    skillCount: 4, skillChoices: ["acro", "athl", "dec", "ins", "intm", "inv", "perc", "perf", "pers", "slt", "ste"],
    expertiseCount: (lvl) => (lvl >= 6 ? 4 : 2),
    recOrder: ["dex", "con", "wis", "int", "cha", "str"],
    goldDice: "4d4", goldMult: 10, goldAvg: 100,
    resource: () => ({ name: "", max: 0, restType: "short" }),
    features: [
      { lvl: 1, name: "Expertise", desc: "Double your proficiency bonus for two chosen skill proficiencies (two more at 6th level)." },
      { lvl: 1, name: "Sneak Attack", desc: "Once per turn, deal extra 1d6 damage (scales every odd level: 2d6 at 3rd, 3d6 at 5th...) when you have advantage or an ally is within 5 ft." },
      { lvl: 1, name: "Thieves' Cant", desc: "Secret mix of dialect, jargon, and code used to hide messages in plain conversation." },
      { lvl: 2, name: "Cunning Action", desc: "Bonus action on each of your turns in combat to Dash, Disengage, or Hide." },
      { lvl: 5, name: "Uncanny Dodge", desc: "Reaction: halve an attacker's damage against you from an attack you can see." }
    ],
    starterArmor: "leather", starterShield: false,
    starterWeapons: [
      { name: "Rapier", ability: "finesse", prof: true, dmg: "1d8", type: "Piercing", notes: "Finesse", weight: 2 },
      { name: "Shortbow", ability: "dex", prof: true, dmg: "1d6", type: "Piercing", notes: "Ammunition (80/320), Two-Handed", weight: 2, ammoName: "Arrows", ammoQty: 20 },
      { name: "Dagger (x2)", ability: "finesse", prof: true, dmg: "1d4", type: "Piercing", notes: "Finesse, Light, Thrown (20/60)", weight: 2 }
    ],
    starterPack: "Burglar's Pack",
    extraGear: [{ name: "Thieves' Tools", qty: 1, weight: 1, equipped: true }]
  },
  Sorcerer: {
    hitDie: 6, saves: ["con", "cha"], spellAbility: "CHA", casterRole: "full",
    subclassLevel: 1, subclasses: ["Draconic Bloodline", "Wild Magic", "Divine Soul", "Shadow Magic", "Aberrant Mind", "Clockwork Soul"],
    armorProfs: [], weaponProfs: ["Daggers", "Darts", "Slings", "Quarterstaffs", "Light Crossbows"], toolProfs: [],
    skillCount: 2, skillChoices: ["arca", "dec", "ins", "intm", "pers", "rel"],
    recOrder: ["cha", "con", "dex", "wis", "int", "str"],
    goldDice: "3d4", goldMult: 10, goldAvg: 75,
    cantripsKnown: (lvl) => (lvl >= 10 ? 6 : lvl >= 4 ? 5 : 4),
    spellsKnown: (lvl) => [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15][Math.min(19, lvl - 1)],
    resource: (lvl) => ({ name: "Sorcery Points", max: lvl >= 2 ? lvl : 0, restType: "long" }),
    features: [
      { lvl: 1, name: "Spellcasting (Sorcerer)", desc: "Charisma-based innate arcane spellcasting." },
      { lvl: 1, name: "Sorcerous Origin", desc: "Manifest powers from your innate magical bloodline or planar anomaly." },
      { lvl: 2, name: "Font of Magic", desc: "Tap into a wellspring of Sorcery Points to create spell slots or fuel Metamagic." },
      { lvl: 3, name: "Metamagic", desc: "Twist your spells with two chosen Metamagic options (Quickened, Twinned, Subtle, Empowered, etc.)." }
    ],
    starterArmor: "unarmored", starterShield: false,
    starterWeapons: [
      { name: "Light Crossbow", ability: "dex", prof: true, dmg: "1d8", type: "Piercing", notes: "Ammunition (80/320), Loading", weight: 5, ammoName: "Crossbow Bolts", ammoQty: 20 },
      { name: "Dagger (x2)", ability: "finesse", prof: true, dmg: "1d4", type: "Piercing", notes: "Finesse, Light, Thrown (20/60)", weight: 2 }
    ],
    starterPack: "Dungeoneer's Pack",
    extraGear: [{ name: "Arcane Focus (Crystal)", qty: 1, weight: 1, equipped: true }]
  },
  Warlock: {
    hitDie: 8, saves: ["wis", "cha"], spellAbility: "CHA", casterRole: "pact",
    subclassLevel: 1, subclasses: ["The Fiend", "The Archfey", "The Great Old One", "The Hexblade", "The Celestial", "The Genie"],
    armorProfs: ["Light Armor"], weaponProfs: ["Simple Weapons"], toolProfs: [],
    skillCount: 2, skillChoices: ["arca", "dec", "hist", "intm", "inv", "nat", "rel"],
    recOrder: ["cha", "con", "dex", "wis", "int", "str"],
    goldDice: "4d4", goldMult: 10, goldAvg: 100,
    cantripsKnown: (lvl) => (lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2),
    spellsKnown: (lvl) => [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15][Math.min(19, lvl - 1)],
    resource: (lvl) => ({ name: "Eldritch Invocations", max: lvl >= 18 ? 8 : lvl >= 15 ? 7 : lvl >= 12 ? 6 : lvl >= 9 ? 5 : lvl >= 7 ? 4 : lvl >= 5 ? 3 : lvl >= 2 ? 2 : 0, restType: "manual" }),
    features: [
      { lvl: 1, name: "Otherworldly Patron", desc: "You have struck a bargain with an otherworldly being, gaining expanded spells and patron features." },
      { lvl: 1, name: "Pact Magic", desc: "Cast Warlock spells using Pact Magic slots that are always cast at your highest slot level and recharge on a Short Rest." },
      { lvl: 2, name: "Eldritch Invocations", desc: "Fragments of forbidden knowledge that imbue you with abiding magical abilities." },
      { lvl: 3, name: "Pact Boon", desc: "Receive a gift from your patron: Pact of the Chain, Pact of the Blade, Pact of the Tome, or Pact of the Talisman." }
    ],
    starterArmor: "leather", starterShield: false,
    starterWeapons: [
      { name: "Light Crossbow", ability: "dex", prof: true, dmg: "1d8", type: "Piercing", notes: "Ammunition (80/320), Loading", weight: 5, ammoName: "Crossbow Bolts", ammoQty: 20 },
      { name: "Dagger (x2)", ability: "finesse", prof: true, dmg: "1d4", type: "Piercing", notes: "Finesse, Light, Thrown (20/60)", weight: 2 }
    ],
    starterPack: "Scholar's Pack",
    extraGear: [{ name: "Arcane Focus (Rod)", qty: 1, weight: 2, equipped: true }]
  },
  Wizard: {
    hitDie: 6, saves: ["int", "wis"], spellAbility: "INT", casterRole: "full",
    subclassLevel: 2, subclasses: ["School of Evocation", "School of Abjuration", "School of Divination", "School of Illusion", "School of Necromancy", "Bladesinging", "Chronurgy Magic"],
    armorProfs: [], weaponProfs: ["Daggers", "Darts", "Slings", "Quarterstaffs", "Light Crossbows"], toolProfs: [],
    skillCount: 2, skillChoices: ["arca", "hist", "ins", "inv", "med", "rel"],
    recOrder: ["int", "con", "dex", "wis", "cha", "str"],
    goldDice: "4d4", goldMult: 10, goldAvg: 100,
    cantripsKnown: (lvl) => (lvl >= 10 ? 5 : lvl >= 4 ? 4 : 3),
    preparedFormula: (lvl, mods) => Math.max(1, lvl + (mods.int || 0)),
    resource: () => ({ name: "Arcane Recovery", max: 1, restType: "long" }),
    features: [
      { lvl: 1, name: "Spellcasting (Wizard)", desc: "Intelligence-based spellcasting from your spellbook. Prepare INT mod + Wizard level spells daily; Ritual Casting." },
      { lvl: 1, name: "Arcane Recovery", desc: "Once per day during a short rest, recover expended spell slots with combined level up to half your Wizard level (rounded up)." },
      { lvl: 2, name: "Arcane Tradition", desc: "Focus your arcane studies into a specialized school of magic." }
    ],
    starterArmor: "unarmored", starterShield: false,
    starterWeapons: [
      { name: "Quarterstaff", ability: "str", prof: true, dmg: "1d6", type: "Bludgeoning", notes: "Versatile (1d8)", weight: 4 },
      { name: "Dagger", ability: "finesse", prof: true, dmg: "1d4", type: "Piercing", notes: "Finesse, Light, Thrown (20/60)", weight: 1 }
    ],
    starterPack: "Scholar's Pack",
    extraGear: [
      { name: "Spellbook", qty: 1, weight: 3, equipped: true },
      { name: "Arcane Focus (Wand)", qty: 1, weight: 1, equipped: true }
    ]
  },
  Artificer: {
    hitDie: 8, saves: ["con", "int"], spellAbility: "INT", casterRole: "half_ceil",
    subclassLevel: 3, subclasses: ["Alchemist", "Armorer", "Artillerist", "Battle Smith"],
    armorProfs: ["Light Armor", "Medium Armor", "Shields"], weaponProfs: ["Simple Weapons"], toolProfs: ["Thieves' Tools", "Tinker's Tools", "1 Artisan's Tool"],
    skillCount: 2, skillChoices: ["arca", "hist", "inv", "med", "nat", "perc", "slt"],
    recOrder: ["int", "con", "dex", "wis", "cha", "str"],
    goldDice: "5d4", goldMult: 10, goldAvg: 125,
    cantripsKnown: (lvl) => (lvl >= 14 ? 4 : lvl >= 10 ? 3 : 2),
    preparedFormula: (lvl, mods) => Math.max(1, Math.floor(lvl / 2) + (mods.int || 0)),
    resource: (lvl) => ({ name: "Active Infusions", max: lvl >= 18 ? 6 : lvl >= 14 ? 5 : lvl >= 10 ? 4 : lvl >= 6 ? 3 : lvl >= 2 ? 2 : 0, restType: "long" }),
    features: [
      { lvl: 1, name: "Magical Tinkering", desc: "Imbue tiny nonmagical objects with light, recorded messages, odors/sounds, or static visual effects." },
      { lvl: 1, name: "Spellcasting (Artificer)", desc: "Intelligence-based spellcasting using Thieves' Tools or Artisan's Tools as a focus." },
      { lvl: 2, name: "Infuse Item", desc: "Turn mundane items into magic items using your known Artificer Infusions." }
    ],
    starterArmor: "scale_mail", starterShield: true,
    starterWeapons: [
      { name: "Light Crossbow", ability: "dex", prof: true, dmg: "1d8", type: "Piercing", notes: "Ammunition (80/320), Loading", weight: 5, ammoName: "Crossbow Bolts", ammoQty: 20 },
      { name: "Mace", ability: "str", prof: true, dmg: "1d6", type: "Bludgeoning", notes: "Simple Melee", weight: 4 }
    ],
    starterPack: "Dungeoneer's Pack",
    extraGear: [{ name: "Thieves' Tools & Tinker's Tools", qty: 1, weight: 11, equipped: true }]
  },
  "Blood Hunter": {
    hitDie: 10, saves: ["dex", "int"], spellAbility: "INT", casterRole: "none",
    subclassLevel: 3, subclasses: ["Order of the Ghostslayer", "Order of the Lycan", "Order of the Mutant", "Order of the Profane Soul"],
    armorProfs: ["Light Armor", "Medium Armor", "Shields"], weaponProfs: ["Simple Weapons", "Martial Weapons"], toolProfs: ["Alchemist's Supplies"],
    skillCount: 3, skillChoices: ["acro", "arca", "athl", "hist", "ins", "inv", "rel", "surv"],
    recOrder: ["dex", "con", "int", "wis", "str", "cha"],
    goldDice: "4d4", goldMult: 10, goldAvg: 100,
    resource: (lvl) => ({ name: "Blood Maledict", max: lvl >= 17 ? 4 : lvl >= 13 ? 3 : lvl >= 6 ? 2 : 1, restType: "short" }),
    features: [
      { lvl: 1, name: "Hunter's Bane", desc: "Advantage on Survival checks to track fey, fiends, or undead, and on INT checks to recall info about them." },
      { lvl: 1, name: "Blood Maledict", desc: "Invoke hemocraft blood curses against your foes (recharges on Short Rest)." },
      { lvl: 2, name: "Crimson Rite & Fighting Style", desc: "Bonus action: take 1 Hemocraft die of damage to imbue a weapon with elemental rite damage." },
      { lvl: 5, name: "Extra Attack", desc: "Attack twice whenever you take the Attack action on your turn." }
    ],
    starterArmor: "studded_leather", starterShield: false,
    starterWeapons: [
      { name: "Rapier", ability: "finesse", prof: true, dmg: "1d8", type: "Piercing", notes: "Finesse", weight: 2 },
      { name: "Light Crossbow", ability: "dex", prof: true, dmg: "1d8", type: "Piercing", notes: "Ammunition (80/320), Loading", weight: 5, ammoName: "Crossbow Bolts", ammoQty: 20 }
    ],
    starterPack: "Explorer's Pack",
    extraGear: [{ name: "Alchemist's Supplies", qty: 1, weight: 8, equipped: true }]
  }
};

const WIZARD_BACKGROUNDS = {
  Acolyte: { skills: ["ins", "rel"], tools: [], languages: ["2 Extra Languages"], gp: 15, gear: ["Holy Symbol", "Prayer Book", "5 Sticks of Incense", "Vestments", "Common Clothes"], feature: { name: "Shelter of the Faithful", desc: "Command the respect of those who share your faith; receive free healing and care at temples and shrines." } },
  Charlatan: { skills: ["dec", "slt"], tools: ["Disguise Kit", "Forgery Kit"], languages: [], gp: 15, gear: ["Fine Clothes", "Disguise Kit", "Weighted Dice / Marked Cards"], feature: { name: "False Identity", desc: "You have created a second identity complete with documentation, acquaintances, and disguises." } },
  Criminal: { skills: ["dec", "ste"], tools: ["1 Gaming Set", "Thieves' Tools"], languages: [], gp: 15, gear: ["Crowbar", "Dark Common Clothes with Hood"], feature: { name: "Criminal Contact", desc: "You have a reliable and trustworthy contact who acts as your liaison to a network of other criminals." } },
  Entertainer: { skills: ["acro", "perf"], tools: ["Disguise Kit", "1 Musical Instrument"], languages: [], gp: 15, gear: ["Musical Instrument", "Favor of an Admirer", "Costume"], feature: { name: "By Popular Demand", desc: "You can always find a place to perform and receive modest lodging and food in exchange." } },
  "Folk Hero": { skills: ["anim", "surv"], tools: ["1 Artisan's Tool", "Vehicles (Land)"], languages: [], gp: 10, gear: ["Artisan's Tools", "Shovel", "Iron Pot", "Common Clothes"], feature: { name: "Rustic Hospitality", desc: "Common folk readily shield you from the law or anyone else searching for you, and offer modest shelter." } },
  "Guild Artisan": { skills: ["ins", "pers"], tools: ["1 Artisan's Tool"], languages: ["1 Extra Language"], gp: 15, gear: ["Artisan's Tools", "Letter of Introduction", "Traveler's Clothes"], feature: { name: "Guild Membership", desc: "Your guild provides lodging, legal support, and access to powerful political and mercantile connections." } },
  Hermit: { skills: ["med", "rel"], tools: ["Herbalism Kit"], languages: ["1 Extra Language"], gp: 5, gear: ["Scroll Case of Notes", "Winter Blanket", "Common Clothes", "Herbalism Kit"], feature: { name: "Discovery", desc: "Your quiet seclusion unveiled a unique and powerful truth about the cosmos, deities, or ancient lore." } },
  Noble: { skills: ["hist", "pers"], tools: ["1 Gaming Set"], languages: ["1 Extra Language"], gp: 25, gear: ["Fine Clothes", "Signet Ring", "Scroll of Pedigree"], feature: { name: "Position of Privilege", desc: "Welcome in high society; common folk assume you have the right to be wherever you are." } },
  Outlander: { skills: ["athl", "surv"], tools: ["1 Musical Instrument"], languages: ["1 Extra Language"], gp: 10, gear: ["Staff", "Hunting Trap", "Trophy from Animal", "Traveler's Clothes"], feature: { name: "Wanderer", desc: "Excellent memory for maps and geography; can find food and fresh water for yourself and up to five others each day." } },
  Sage: { skills: ["arca", "hist"], tools: [], languages: ["2 Extra Languages"], gp: 10, gear: ["Bottle of Black Ink", "Quill", "Small Knife", "Letter from Dead Colleague", "Common Clothes"], feature: { name: "Researcher", desc: "When you attempt to learn or recall lore you do not know, you often know where and from whom you can obtain it." } },
  Sailor: { skills: ["athl", "perc"], tools: ["Navigator's Tools", "Vehicles (Water)"], languages: [], gp: 10, gear: ["Belaying Pin (Club)", "50 ft. Silk Rope", "Lucky Charm", "Common Clothes"], feature: { name: "Ship's Passage", desc: "Secure free passage on a sailing ship for yourself and your companions in exchange for assisting the crew." } },
  Soldier: { skills: ["athl", "intm"], tools: ["1 Gaming Set", "Vehicles (Land)"], languages: [], gp: 10, gear: ["Insignia of Rank", "Trophy from Fallen Enemy", "Bone Dice", "Common Clothes"], feature: { name: "Military Rank", desc: "Soldiers loyal to your former military organization recognize your authority and grant access to friendly encampments." } },
  Urchin: { skills: ["slt", "ste"], tools: ["Disguise Kit", "Thieves' Tools"], languages: [], gp: 10, gear: ["Small Knife", "Map of Home City", "Pet Mouse", "Token of Parents", "Common Clothes"], feature: { name: "City Secrets", desc: "You know the secret patterns and flow of cities and can travel between any two locations twice as fast as normal." } }
};

const WIZARD_ARMOR_CATALOG = [
  { id: "unarmored", label: "Unarmored (10 + DEX)", type: "none", base: 10, dexCap: 99, weight: 0 },
  { id: "unarmored_barb", label: "Unarmored Defense: Barbarian (10 + DEX + CON)", type: "barb", base: 10, dexCap: 99, weight: 0 },
  { id: "unarmored_monk", label: "Unarmored Defense: Monk (10 + DEX + WIS)", type: "monk", base: 10, dexCap: 99, weight: 0 },
  { id: "draconic", label: "Draconic Resilience / Mage Armor (13 + DEX)", type: "none", base: 13, dexCap: 99, weight: 0 },
  { id: "tortle", label: "Natural Armor: Tortle Shell (17)", type: "fixed", base: 17, dexCap: 0, weight: 0 },
  { id: "leather", label: "Leather Armor (11 + DEX)", type: "light", base: 11, dexCap: 99, weight: 10 },
  { id: "studded_leather", label: "Studded Leather (12 + DEX)", type: "light", base: 12, dexCap: 99, weight: 13 },
  { id: "hide", label: "Hide Armor (12 + DEX max 2)", type: "medium", base: 12, dexCap: 2, weight: 12 },
  { id: "chain_shirt", label: "Chain Shirt (13 + DEX max 2)", type: "medium", base: 13, dexCap: 2, weight: 20 },
  { id: "scale_mail", label: "Scale Mail (14 + DEX max 2)", type: "medium", base: 14, dexCap: 2, weight: 45 },
  { id: "breastplate", label: "Breastplate (14 + DEX max 2)", type: "medium", base: 14, dexCap: 2, weight: 20 },
  { id: "half_plate", label: "Half Plate (15 + DEX max 2)", type: "medium", base: 15, dexCap: 2, weight: 40 },
  { id: "ring_mail", label: "Ring Mail (14)", type: "heavy", base: 14, dexCap: 0, weight: 40 },
  { id: "chain_mail", label: "Chain Mail (16)", type: "heavy", base: 16, dexCap: 0, weight: 55 },
  { id: "splint", label: "Splint Armor (17)", type: "heavy", base: 17, dexCap: 0, weight: 60 },
  { id: "plate", label: "Plate Armor (18)", type: "heavy", base: 18, dexCap: 0, weight: 65 }
];

const WIZARD_PACKS = {
  "Burglar's Pack": [{ name: "Burglar's Pack (Backpack, Ball Bearings, 10 ft String, Bell, 5 Candles, Crowbar, Hammer, 10 Pitons, Hooded Lantern, 2 Oil, 5 Rations, Tinderbox, Waterskin, 50 ft Rope)", qty: 1, weight: 44 }],
  "Diplomat's Pack": [{ name: "Diplomat's Pack (Chest, 2 Cases, Fine Clothes, Ink, Pen, Lamp, 2 Oil, 5 Paper, Perfume, Sealing Wax, Soap)", qty: 1, weight: 36 }],
  "Dungeoneer's Pack": [{ name: "Dungeoneer's Pack (Backpack, Crowbar, Hammer, 10 Pitons, 10 Torches, Tinderbox, 10 Rations, Waterskin, 50 ft Hempen Rope)", qty: 1, weight: 61 }],
  "Entertainer's Pack": [{ name: "Entertainer's Pack (Backpack, Bedroll, 2 Costumes, 5 Candles, 5 Rations, Waterskin, Disguise Kit)", qty: 1, weight: 38 }],
  "Explorer's Pack": [{ name: "Explorer's Pack (Backpack, Bedroll, Mess Kit, Tinderbox, 10 Torches, 10 Rations, Waterskin, 50 ft Hempen Rope)", qty: 1, weight: 59 }],
  "Priest's Pack": [{ name: "Priest's Pack (Backpack, Blanket, 10 Candles, Tinderbox, Alms Box, 2 Incense, Censer, Vestments, 2 Rations, Waterskin)", qty: 1, weight: 24 }],
  "Scholar's Pack": [{ name: "Scholar's Pack (Backpack, Book of Lore, Ink, Ink Pen, 10 Parchment, Little Bag of Sand, Small Knife)", qty: 1, weight: 10 }]
};

let wizState = null;

function createDefaultWizardState() {
  return {
    step: 0,
    visitedSteps: new Set([0]),
    charName: "",
    playerName: "",
    level: 1,
    advancement: "xp",
    alignment: "Neutral Good",
    avatarDataUrl: "",
    avatarPresetId: "",
    race: "Human",
    subrace: "Standard Human",
    asiMode: "flex21",
    asiPlus2: "str",
    asiPlus1A: "con",
    asiPlus1B: "dex",
    charClass: "Fighter",
    subclass: "",
    customSubclass: "",
    hpMethod: "fixed",
    rolledHpPerLevel: {},
    abilityMethod: "standard",
    standardAssign: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
    pointBuy: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
    rolledPool: [],
    rolledAssign: { str: null, dex: null, con: null, int: null, wis: null, cha: null },
    background: "Soldier",
    pickedSkills: [],
    pickedExpertise: [],
    extraLanguages: "",
    casterOverride: "auto",
    spellAbilityOverride: "",
    selectedSpells: [],
    spellSearch: "",
    spellFilterClassOnly: true,
    spellFilterLevel: "all",
    equipMode: "package",
    startingGoldGp: 125,
    armorId: "chain_mail",
    useShield: true,
    packName: "Dungeoneer's Pack",
    personalityTraits: "",
    ideals: "",
    bonds: "",
    flaws: "",
    backstory: "",
    extraCounters: []
  };
}

function wizGetRaceMeta(race, subrace) {
  const base = WIZARD_RACE_PROFILES[race] || WIZARD_RACE_PROFILES.Human;
  const sub = (base.subraceExtras && base.subraceExtras[subrace]) || {};
  const speed = DND_RACE_SPEEDS[subrace] ?? sub.speed ?? DND_RACE_SPEEDS[race] ?? base.speed ?? 30;
  return {
    size: sub.size || base.size || "Medium",
    speed,
    senses: sub.senses || base.senses || "",
    resistances: sub.resistances || base.resistances || "",
    languages: [...(base.languages || []), ...(sub.languages || [])],
    profs: [...(base.profs || []), ...(sub.profs || [])],
    skills: [...(base.skills || []), ...(sub.skills || [])],
    bonusSkillPicks: (base.bonusSkillPicks || 0) + (sub.bonusSkillPicks || 0),
    hpPerLevel: (base.hpPerLevel || 0) + (sub.hpPerLevel || 0),
    naturalAc: sub.naturalAc || base.naturalAc || 0,
    acBonus: (base.acBonus || 0) + (sub.acBonus || 0),
    classicAsi: sub.classicAsi || base.classicAsi || { str: 2, con: 1 },
    traits: [...(base.traits || []), ...(sub.traits || [])]
  };
}

function wizGetClassMeta(cls) {
  const base = WIZARD_CLASS_PROFILES[cls] || WIZARD_CLASS_PROFILES.Fighter;
  const catalogSubs = typeof getSubclassesForClass === "function" ? getSubclassesForClass(cls) : [];
  return {
    ...base,
    subclasses: catalogSubs.length > 0 ? catalogSubs : (base.subclasses || [])
  };
}

function wizGetRacialBonuses() {
  const bonuses = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  if (!wizState) return bonuses;
  if (wizState.asiMode === "classic") {
    const meta = wizGetRaceMeta(wizState.race, wizState.subrace);
    Object.entries(meta.classicAsi || {}).forEach(([k, v]) => {
      if (bonuses[k] !== undefined) bonuses[k] += v;
    });
  } else if (wizState.asiMode === "flex21") {
    if (wizState.asiPlus2) bonuses[wizState.asiPlus2] += 2;
    if (wizState.asiPlus1A && wizState.asiPlus1A !== wizState.asiPlus2) bonuses[wizState.asiPlus1A] += 1;
  } else if (wizState.asiMode === "flex111") {
    const picked = new Set([wizState.asiPlus2, wizState.asiPlus1A, wizState.asiPlus1B].filter(Boolean));
    picked.forEach((s) => { bonuses[s] += 1; });
  }
  return bonuses;
}

function wizGetBaseAbilities() {
  const base = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  if (!wizState) return base;
  if (wizState.abilityMethod === "standard") {
    WIZARD_STAT_KEYS.forEach((k) => { base[k] = parseInt(wizState.standardAssign[k], 10) || 10; });
  } else if (wizState.abilityMethod === "pointbuy") {
    WIZARD_STAT_KEYS.forEach((k) => { base[k] = parseInt(wizState.pointBuy[k], 10) || 8; });
  } else {
    WIZARD_STAT_KEYS.forEach((k) => {
      const poolId = wizState.rolledAssign[k];
      const entry = wizState.rolledPool.find((p) => p.id === poolId);
      base[k] = entry ? entry.total : 10;
    });
  }
  return base;
}

function wizGetFinalAbilities() {
  const base = wizGetBaseAbilities();
  const racial = wizGetRacialBonuses();
  const final = {};
  const mods = {};
  WIZARD_STAT_KEYS.forEach((k) => {
    final[k] = Math.min(20, Math.max(3, (base[k] || 10) + (racial[k] || 0)));
    mods[k] = getModifier(final[k]);
  });
  return { base, racial, final, mods };
}

function wizComputeHp() {
  const clsMeta = wizGetClassMeta(wizState.charClass);
  const raceMeta = wizGetRaceMeta(wizState.race, wizState.subrace);
  const { mods } = wizGetFinalAbilities();
  const conMod = mods.con || 0;
  const hd = clsMeta.hitDie || 8;
  const avgPerLvl = Math.floor(hd / 2) + 1;
  const lvl = Math.min(20, Math.max(1, parseInt(wizState.level, 10) || 1));
  const activeSub = (wizState.subclass === "__custom__" ? wizState.customSubclass : wizState.subclass) || "";
  const draconicBonus = (wizState.charClass === "Sorcerer" && activeSub.toLowerCase().includes("draconic")) ? 1 : 0;
  const extraPerLvl = (raceMeta.hpPerLevel || 0) + draconicBonus;

  let total = Math.max(1, hd + conMod + extraPerLvl);
  for (let l = 2; l <= lvl; l++) {
    const roll = wizState.hpMethod === "rolled"
      ? (parseInt(wizState.rolledHpPerLevel[l], 10) || avgPerLvl)
      : avgPerLvl;
    total += Math.max(1, roll + conMod + extraPerLvl);
  }
  return { total, hd, avgPerLvl, conMod, extraPerLvl };
}

function wizComputeAc() {
  const { mods } = wizGetFinalAbilities();
  const raceMeta = wizGetRaceMeta(wizState.race, wizState.subrace);
  const armor = WIZARD_ARMOR_CATALOG.find((a) => a.id === wizState.armorId) || WIZARD_ARMOR_CATALOG[0];
  let ac = 10 + (mods.dex || 0);
  if (armor.type === "barb") {
    ac = 10 + (mods.dex || 0) + (mods.con || 0);
  } else if (armor.type === "monk") {
    ac = 10 + (mods.dex || 0) + (mods.wis || 0);
  } else if (armor.type === "fixed" || armor.type === "heavy") {
    ac = armor.base;
  } else {
    ac = armor.base + Math.min(armor.dexCap, mods.dex || 0);
  }
  const shieldApplies = wizState.useShield && armor.type !== "monk";
  if (shieldApplies) ac += 2;
  if (raceMeta.acBonus) ac += raceMeta.acBonus;
  const noteParts = [armor.label.split(" (")[0]];
  if (shieldApplies) noteParts.push("Shield (+2)");
  if (raceMeta.acBonus) noteParts.push(`Integrated Protection (+${raceMeta.acBonus})`);
  return { ac, note: noteParts.join(" + "), armor, shieldApplies };
}

function wizGetEffectiveCasterProfile() {
  const clsMeta = wizGetClassMeta(wizState.charClass);
  const lvl = Math.min(20, Math.max(1, parseInt(wizState.level, 10) || 1));
  const subUnlocked = lvl >= (clsMeta.subclassLevel || 3);
  const activeSub = subUnlocked
    ? ((wizState.subclass === "__custom__" ? wizState.customSubclass : wizState.subclass) || "")
    : "";
  const subDef = activeSub && typeof getSubclassDefinition === "function"
    ? getSubclassDefinition(wizState.charClass, activeSub)
    : null;
  const autoRole = subDef?.casterRole || getClassCasterRole(wizState.charClass, activeSub);
  const role = wizState.casterOverride === "auto" ? autoRole : wizState.casterOverride;

  let spellAbility = wizState.spellAbilityOverride || clsMeta.spellAbility || subDef?.spellAbility || "";
  if (!spellAbility && role !== "none") {
    if (activeSub.toLowerCase().includes("eldritch knight") || activeSub.toLowerCase().includes("arcane trickster")) spellAbility = "INT";
    else spellAbility = "CHA";
  }

  const spellListClass = subDef?.spellListClass || wizState.charClass;
  const subclassSpells = activeSub && typeof getSubclassSpellsUpToLevel === "function"
    ? getSubclassSpellsUpToLevel(wizState.charClass, activeSub, lvl)
    : [];
  const subclassSpellSet = new Set(subclassSpells.map((s) => normalizeSpellLookupKey(s.spell)));

  let slots = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  let pact = { slots: 0, level: 1 };
  if (role === "pact") {
    pact = { ...WARLOCK_PACT_TABLE[Math.min(20, lvl) - 1] };
  } else if (role !== "none") {
    let effLvl = 0;
    if (role === "full") effLvl = lvl;
    else if (role === "half_ceil") effLvl = Math.ceil(lvl / 2);
    else if (role === "half") effLvl = lvl >= 2 ? Math.ceil(lvl / 2) : 0;
    else if (role === "third") effLvl = lvl >= 3 ? Math.ceil(lvl / 3) : 0;
    if (effLvl > 0) slots = [...DND_FULL_CASTER_SLOTS[Math.min(20, effLvl) - 1]];
  }

  const { mods } = wizGetFinalAbilities();
  const prof = getProfBonus(lvl);
  const abilityKey = (spellAbility || "").toLowerCase();
  const castMod = mods[abilityKey] ?? 0;
  const spellDc = role !== "none" ? 8 + prof + castMod : 0;
  const spellAtk = role !== "none" ? prof + castMod : 0;
  const maxSpellLevel = role === "pact"
    ? pact.level
    : slots.reduce((highest, count, idx) => (count > 0 ? idx + 1 : highest), 0);

  const cantripCap = typeof clsMeta.cantripsKnown === "function"
    ? clsMeta.cantripsKnown(lvl)
    : (role === "third" ? (lvl >= 10 ? 3 : 2) : (role === "full" ? 3 : 0));
  const preparedMax = typeof clsMeta.preparedFormula === "function"
    ? clsMeta.preparedFormula(lvl, mods)
    : 0;
  const spellsKnownCap = typeof clsMeta.spellsKnown === "function"
    ? clsMeta.spellsKnown(lvl)
    : (preparedMax > 0 ? preparedMax : (role === "third" && lvl >= 3 ? Math.max(3, Math.floor(lvl * 0.7) + 2) : 0));

  return { role, autoRole, spellAbility, spellListClass, activeSub, subclassSpells, subclassSpellSet, spellDc, spellAtk, slots, pact, maxSpellLevel, cantripCap, preparedMax, spellsKnownCap };
}

function wizGetSkillBreakdown() {
  const raceMeta = wizGetRaceMeta(wizState.race, wizState.subrace);
  const clsMeta = wizGetClassMeta(wizState.charClass);
  const bgMeta = WIZARD_BACKGROUNDS[wizState.background] || WIZARD_BACKGROUNDS.Soldier;
  const lvl = Math.min(20, Math.max(1, parseInt(wizState.level, 10) || 1));

  const fixedRace = new Set(raceMeta.skills || []);
  const fixedBg = new Set(bgMeta.skills || []);
  const fixedAll = new Set([...fixedRace, ...fixedBg]);

  const totalPicksAllowed = (clsMeta.skillCount || 2) + (raceMeta.bonusSkillPicks || 0);
  const expertiseAllowed = typeof clsMeta.expertiseCount === "function" ? clsMeta.expertiseCount(lvl) : 0;

  // Clean pickedSkills so they don't overlap fixed
  const validPicked = (wizState.pickedSkills || []).filter((k) => !fixedAll.has(k));
  const allProficient = new Set([...fixedAll, ...validPicked]);
  const validExpertise = (wizState.pickedExpertise || []).filter((k) => allProficient.has(k));

  return { fixedRace, fixedBg, fixedAll, validPicked, allProficient, validExpertise, totalPicksAllowed, expertiseAllowed, classChoices: new Set(clsMeta.skillChoices || []) };
}

function wizSyncClassDefaults(newClass) {
  const meta = wizGetClassMeta(newClass);
  wizState.charClass = newClass;
  wizState.subclass = meta.subclasses?.[0] || "";
  wizState.customSubclass = "";
  wizState.armorId = meta.starterArmor || "unarmored";
  wizState.useShield = !!meta.starterShield;
  wizState.packName = meta.starterPack || "Explorer's Pack";
  wizState.startingGoldGp = meta.goldAvg || 100;
  wizState.casterOverride = "auto";
  wizState.spellAbilityOverride = "";
  // Auto-recommend Standard Array for class if user hasn't left Step 3 yet
  if (!wizState.visitedSteps.has(3)) {
    const rec = meta.recOrder || WIZARD_STAT_KEYS;
    rec.forEach((stat, idx) => {
      wizState.standardAssign[stat] = WIZARD_STANDARD_ARRAY[idx];
      wizState.pointBuy[stat] = WIZARD_STANDARD_ARRAY[idx];
    });
  }
  // Auto-select default valid class skills up to skillCount
  const breakdown = wizGetSkillBreakdown();
  const autoPicks = [];
  for (const k of meta.skillChoices || []) {
    if (autoPicks.length >= breakdown.totalPicksAllowed) break;
    if (!breakdown.fixedAll.has(k)) autoPicks.push(k);
  }
  wizState.pickedSkills = autoPicks;
  wizState.pickedExpertise = [];
  wizState.selectedSpells = [];
}

function wizGetAllAvailableSpells() {
  const list = (Array.isArray(allSpellsCache) && allSpellsCache.length > 0) ? allSpellsCache : BUILTIN_SPELLS;
  return list.map((s) => {
    const lvlNum = parseSpellBaseLevel(s);
    return { ...s, _lvlNum: lvlNum };
  });
}

function wizAutoPickStarterSpells() {
  const prof = wizGetEffectiveCasterProfile();
  if (prof.role === "none") return;
  const all = wizGetAllAvailableSpells();
  const targetClsLower = (prof.spellListClass || wizState.charClass || "").toLowerCase();
  const matchesClass = (sp) => {
    if (prof.subclassSpellSet.has(normalizeSpellLookupKey(sp.name))) return true;
    const tag = String(sp.classesTag || sp.classes || "").toLowerCase();
    return !tag || tag.includes(targetClsLower);
  };

  const byNorm = new Map(all.map((s) => [normalizeSpellLookupKey(s.name), s]));
  const picked = [];
  prof.subclassSpells.forEach((entry) => {
    const found = byNorm.get(normalizeSpellLookupKey(entry.spell));
    if (found) picked.push(found.name);
  });

  const cantrips = all.filter((s) => s._lvlNum === 0 && matchesClass(s));
  const leveled = all.filter((s) => s._lvlNum >= 1 && s._lvlNum <= Math.max(1, prof.maxSpellLevel) && matchesClass(s));

  cantrips.slice(0, prof.cantripCap).forEach((s) => picked.push(s.name));
  leveled.slice(0, Math.max(1, prof.spellsKnownCap)).forEach((s) => picked.push(s.name));
  wizState.selectedSpells = Array.from(new Set(picked));
}

function wizRoll4d6DropLowestPool() {
  const pool = [];
  for (let i = 0; i < 6; i++) {
    const dice = [1, 2, 3, 4].map(() => Math.floor(Math.random() * 6) + 1);
    let minIdx = 0;
    for (let j = 1; j < 4; j++) {
      if (dice[j] < dice[minIdx]) minIdx = j;
    }
    const total = dice.reduce((a, b) => a + b, 0) - dice[minIdx];
    pool.push({ id: `roll_${i}_${Date.now()}`, dice, droppedIdx: minIdx, total });
  }
  pool.sort((a, b) => b.total - a.total);
  wizState.rolledPool = pool;
  const rec = wizGetClassMeta(wizState.charClass).recOrder || WIZARD_STAT_KEYS;
  wizState.rolledAssign = { str: null, dex: null, con: null, int: null, wis: null, cha: null };
  rec.forEach((stat, idx) => {
    wizState.rolledAssign[stat] = pool[idx]?.id || null;
  });
}

function openNewCharChoiceModal() {
  const modal = document.getElementById("newCharChoiceModal");
  if (!modal) {
    openCharWizard();
    return;
  }
  modal.classList.add("open");
  document.getElementById("chooseGuidedWizardBtn")?.focus();
}

function openCharWizard() {
  wizState = createDefaultWizardState();
  wizSyncClassDefaults("Fighter");
  wizRoll4d6DropLowestPool();
  const modal = document.getElementById("charWizardModal");
  if (!modal) return;
  modal.classList.add("open");
  renderCharWizard();
  document.getElementById("wizStage")?.focus();
}

function closeCharWizard() {
  document.getElementById("charWizardModal")?.classList.remove("open");
}

function renderCharWizard() {
  if (!wizState) return;
  const stepIdx = wizState.step;
  const stepObj = WIZARD_STEPS[stepIdx];
  const subtitle = document.getElementById("wizStepSubtitle");
  if (subtitle) subtitle.textContent = `Step ${stepIdx + 1} of ${WIZARD_STEPS.length}: ${stepObj.title}`;

  const stepper = document.getElementById("wizStepper");
  if (stepper) {
    stepper.innerHTML = WIZARD_STEPS.map((s, idx) => {
      const isActive = idx === stepIdx;
      const isDone = idx < stepIdx || wizState.visitedSteps.has(idx);
      return `
        <button type="button" class="wiz-step-tab ${isActive ? "active" : ""} ${isDone && !isActive ? "done" : ""}" data-wiz-step="${idx}" aria-current="${isActive ? "step" : "false"}">
          <span class="wiz-step-num wiz-num">${isDone && !isActive ? "&#10003;" : idx + 1}</span>
          <span class="wiz-step-label">${escapeHtml(s.short)}</span>
        </button>
      `;
    }).join("");
  }

  const prevBtn = document.getElementById("wizPrevBtn");
  const skipBtn = document.getElementById("wizSkipBtn");
  const nextBtn = document.getElementById("wizNextBtn");
  const finishBtn = document.getElementById("wizFinishBtn");
  const isLast = stepIdx === WIZARD_STEPS.length - 1;
  if (prevBtn) prevBtn.disabled = stepIdx === 0;
  if (skipBtn) skipBtn.hidden = isLast;
  if (nextBtn) nextBtn.hidden = isLast;
  if (finishBtn) finishBtn.hidden = !isLast;

  const stage = document.getElementById("wizStage");
  if (stage) {
    stage.innerHTML = buildWizardStepHtml(stepIdx);
    stage.scrollTop = 0;
  }

  renderWizardLiveSummary();
}

function renderWizardLiveSummary() {
  const aside = document.getElementById("wizLiveSummary");
  if (!aside || !wizState) return;
  const { final, mods } = wizGetFinalAbilities();
  const hp = wizComputeHp();
  const acInfo = wizComputeAc();
  const raceMeta = wizGetRaceMeta(wizState.race, wizState.subrace);
  const prof = getProfBonus(wizState.level);
  const caster = wizGetEffectiveCasterProfile();
  const skillInfo = wizGetSkillBreakdown();
  const activeSub = (wizState.subclass === "__custom__" ? wizState.customSubclass : wizState.subclass) || "";
  const showSub = wizState.level >= (wizGetClassMeta(wizState.charClass).subclassLevel || 3) && activeSub;

  const avatarHtml = wizState.avatarDataUrl
    ? `<img src="${wizState.avatarDataUrl}" alt="Character portrait" width="44" height="44" class="wiz-sum-avatar-img" />`
    : `<div class="wiz-sum-avatar-placeholder" aria-hidden="true">${escapeHtml((wizState.charName || "?").trim().charAt(0).toUpperCase() || "?")}</div>`;

  aside.innerHTML = `
    <div class="wiz-sum-card">
      <div class="wiz-sum-head">
        ${avatarHtml}
        <div class="wiz-sum-ident">
          <div class="wiz-sum-name">${escapeHtml(wizState.charName || "Untitled Character")}</div>
          <div class="wiz-sum-sub">${escapeHtml(wizState.subrace || wizState.race)}, Lvl ${wizState.level} ${escapeHtml(wizState.charClass)}</div>
          ${showSub ? `<div class="wiz-sum-arch">${escapeHtml(activeSub)}</div>` : ""}
        </div>
      </div>

      <div class="wiz-sum-vitals">
        <div class="wiz-sum-vital"><span>Max HP</span><strong class="wiz-num">${hp.total}</strong></div>
        <div class="wiz-sum-vital"><span>AC</span><strong class="wiz-num">${acInfo.ac}</strong></div>
        <div class="wiz-sum-vital"><span>Speed</span><strong class="wiz-num">${raceMeta.speed} ft</strong></div>
        <div class="wiz-sum-vital"><span>Prof</span><strong class="wiz-num">${formatSigned(prof)}</strong></div>
      </div>

      <div class="wiz-sum-stats-grid">
        ${WIZARD_STAT_KEYS.map((k) => `
          <div class="wiz-sum-stat">
            <span class="wiz-sum-stat-lbl">${WIZARD_STAT_LABELS[k]}</span>
            <strong class="wiz-num">${final[k]}</strong>
            <small class="wiz-num">${formatSigned(mods[k])}</small>
          </div>
        `).join("")}
      </div>

      <dl class="wiz-sum-meta-list">
        <div><dt>Background</dt><dd>${escapeHtml(wizState.background)}</dd></div>
        <div><dt>Alignment</dt><dd>${escapeHtml(wizState.alignment)}</dd></div>
        <div><dt>Skills</dt><dd class="wiz-num">${skillInfo.allProficient.size} prof${skillInfo.validExpertise.length ? `, ${skillInfo.validExpertise.length} exp` : ""}</dd></div>
        <div><dt>Hit Dice</dt><dd class="wiz-num">${wizState.level}d${hp.hd}</dd></div>
        ${caster.role !== "none" ? `<div><dt>Spell DC / Atk</dt><dd class="wiz-num">DC ${caster.spellDc} / ${formatSigned(caster.spellAtk)}</dd></div>` : ""}
        ${caster.role !== "none" ? `<div><dt>Spells</dt><dd class="wiz-num">${wizState.selectedSpells.length}</dd></div>` : ""}
      </dl>
    </div>
  `;
}

function buildWizardStepHtml(stepIdx) {
  switch (stepIdx) {
    case 0: return buildWizStep1Concept();
    case 1: return buildWizStep2Race();
    case 2: return buildWizStep3ClassHp();
    case 3: return buildWizStep4Abilities();
    case 4: return buildWizStep5BackgroundSkills();
    case 5: return buildWizStep6Spellcasting();
    case 6: return buildWizStep7EquipmentAc();
    case 7: return buildWizStep8Review();
    default: return "";
  }
}

function buildWizStep1Concept() {
  const lvl = wizState.level;
  const prof = getProfBonus(lvl);
  const xpSeed = WIZARD_XP_THRESHOLDS[Math.min(19, Math.max(0, lvl - 1))];
  return `
    <div class="wiz-section">
      <div class="wiz-section-head">
        <h4 class="wiz-section-title">Identity &amp; Level</h4>
      </div>

      <div class="wiz-grid-2">
        <label class="wiz-field">
          <span>Character Name</span>
          <input type="text" id="wizCharName" class="wiz-input" value="${escapeHtml(wizState.charName)}" placeholder="Character name" />
        </label>
        <label class="wiz-field">
          <span>Player Name</span>
          <input type="text" id="wizPlayerName" class="wiz-input" value="${escapeHtml(wizState.playerName)}" placeholder="Player name (optional)" />
        </label>
      </div>

      <div class="wiz-grid-3">
        <label class="wiz-field">
          <span>Starting Level (1 to 20)</span>
          <div class="wiz-level-picker">
            <input type="range" id="wizLevelRange" min="1" max="20" value="${lvl}" aria-label="Starting level slider" />
            <input type="number" id="wizLevelNum" class="wiz-input wiz-num-sm wiz-num" min="1" max="20" value="${lvl}" aria-label="Starting level" />
          </div>
          <small class="wiz-hint wiz-num">Proficiency ${formatSigned(prof)}, Hit Dice ${lvl}</small>
        </label>

        <label class="wiz-field">
          <span>Advancement</span>
          <select id="wizAdvancement" class="wiz-select">
            <option value="xp" ${wizState.advancement === "xp" ? "selected" : ""}>XP (${xpSeed.toLocaleString()} XP)</option>
            <option value="milestone" ${wizState.advancement === "milestone" ? "selected" : ""}>Milestone</option>
          </select>
        </label>

        <label class="wiz-field">
          <span>Alignment</span>
          <select id="wizAlignment" class="wiz-select">
            ${WIZARD_ALIGNMENTS.map((al) => `<option value="${escapeHtml(al)}" ${wizState.alignment === al ? "selected" : ""}>${escapeHtml(al)}</option>`).join("")}
          </select>
        </label>
      </div>

      <div class="wiz-panel">
        <div class="wiz-panel-head">
          <span class="wiz-panel-label">Portrait (optional)</span>
          <div class="wiz-inline-actions">
            <label class="btn btn-outline btn-xs wiz-upload-lbl">
              Upload image
              <input type="file" id="wizAvatarUpload" accept="image/*" hidden />
            </label>
            ${wizState.avatarDataUrl ? `<button type="button" class="btn btn-ghost btn-xs" id="wizClearAvatarBtn">Clear</button>` : ""}
          </div>
        </div>
        <div class="wiz-preset-grid">
          ${WIZARD_PORTRAIT_PRESETS.map((p) => {
            const dataUri = "data:image/svg+xml;utf8," + encodeURIComponent(p.svg);
            const active = wizState.avatarPresetId === p.id;
            return `
              <button type="button" class="wiz-preset-btn ${active ? "active" : ""}" data-wiz-preset="${p.id}" aria-pressed="${active}">
                <img src="${dataUri}" alt="${escapeHtml(p.label)} crest" width="44" height="44" />
                <span>${escapeHtml(p.label)}</span>
              </button>
            `;
          }).join("")}
        </div>
      </div>
    </div>
  `;
}

function buildWizStep2Race() {
  const catalogEntry = DND_RACES_CATALOG.find((r) => r.race === wizState.race) || DND_RACES_CATALOG[0];
  const subraces = catalogEntry.subraces || [wizState.race];
  const meta = wizGetRaceMeta(wizState.race, wizState.subrace);
  const asiWarning = (wizState.asiMode === "flex21" && wizState.asiPlus2 === wizState.asiPlus1A)
    || (wizState.asiMode === "flex111" && new Set([wizState.asiPlus2, wizState.asiPlus1A, wizState.asiPlus1B]).size < 3);

  return `
    <div class="wiz-section">
      <div class="wiz-section-head">
        <h4 class="wiz-section-title">Species &amp; Subrace</h4>
      </div>

      <div class="wiz-grid-2">
        <label class="wiz-field">
          <span>Species / Race</span>
          <select id="wizRaceSelect" class="wiz-select">
            ${DND_RACES_CATALOG.map((r) => `<option value="${escapeHtml(r.race)}" ${wizState.race === r.race ? "selected" : ""}>${escapeHtml(r.race)}</option>`).join("")}
          </select>
        </label>
        <label class="wiz-field">
          <span>Subrace</span>
          <select id="wizSubraceSelect" class="wiz-select">
            ${subraces.map((sr) => `<option value="${escapeHtml(sr)}" ${wizState.subrace === sr ? "selected" : ""}>${escapeHtml(sr)}</option>`).join("")}
          </select>
        </label>
      </div>

      <dl class="wiz-spec-bar">
        <div><dt>Size</dt><dd>${escapeHtml(meta.size)}</dd></div>
        <div><dt>Speed</dt><dd class="wiz-num">${meta.speed} ft.</dd></div>
        <div><dt>Senses</dt><dd>${escapeHtml(meta.senses || "Normal")}</dd></div>
        <div><dt>Languages</dt><dd>${escapeHtml(meta.languages.join(", "))}</dd></div>
      </dl>

      <div class="wiz-panel">
        <div class="wiz-panel-head">
          <span class="wiz-panel-label">Ability Score Increases</span>
          <div class="wiz-seg-group" role="group" aria-label="Racial ability bonus rule">
            <button type="button" class="wiz-seg-btn ${wizState.asiMode === "flex21" ? "active" : ""}" data-wiz-asi-mode="flex21">+2 / +1</button>
            <button type="button" class="wiz-seg-btn ${wizState.asiMode === "flex111" ? "active" : ""}" data-wiz-asi-mode="flex111">+1 / +1 / +1</button>
            <button type="button" class="wiz-seg-btn ${wizState.asiMode === "classic" ? "active" : ""}" data-wiz-asi-mode="classic">Classic</button>
          </div>
        </div>

        ${wizState.asiMode === "flex21" ? `
          <div class="wiz-grid-2">
            <label class="wiz-field">
              <span>+2 Bonus</span>
              <select id="wizAsiPlus2" class="wiz-select">
                ${WIZARD_STAT_KEYS.map((k) => `<option value="${k}" ${wizState.asiPlus2 === k ? "selected" : ""}>${WIZARD_STAT_LABELS[k]} (+2)</option>`).join("")}
              </select>
            </label>
            <label class="wiz-field">
              <span>+1 Bonus</span>
              <select id="wizAsiPlus1A" class="wiz-select">
                ${WIZARD_STAT_KEYS.map((k) => `<option value="${k}" ${wizState.asiPlus1A === k ? "selected" : ""} ${k === wizState.asiPlus2 ? "disabled" : ""}>${WIZARD_STAT_LABELS[k]} (+1)${k === wizState.asiPlus2 ? " (used)" : ""}</option>`).join("")}
              </select>
            </label>
          </div>
        ` : wizState.asiMode === "flex111" ? `
          <div class="wiz-grid-3">
            <label class="wiz-field">
              <span>First +1</span>
              <select id="wizAsiPlus2" class="wiz-select">
                ${WIZARD_STAT_KEYS.map((k) => `<option value="${k}" ${wizState.asiPlus2 === k ? "selected" : ""}>${WIZARD_STAT_LABELS[k]} (+1)</option>`).join("")}
              </select>
            </label>
            <label class="wiz-field">
              <span>Second +1</span>
              <select id="wizAsiPlus1A" class="wiz-select">
                ${WIZARD_STAT_KEYS.map((k) => `<option value="${k}" ${wizState.asiPlus1A === k ? "selected" : ""} ${k === wizState.asiPlus2 ? "disabled" : ""}>${WIZARD_STAT_LABELS[k]} (+1)</option>`).join("")}
              </select>
            </label>
            <label class="wiz-field">
              <span>Third +1</span>
              <select id="wizAsiPlus1B" class="wiz-select">
                ${WIZARD_STAT_KEYS.map((k) => `<option value="${k}" ${wizState.asiPlus1B === k ? "selected" : ""} ${k === wizState.asiPlus2 || k === wizState.asiPlus1A ? "disabled" : ""}>${WIZARD_STAT_LABELS[k]} (+1)</option>`).join("")}
              </select>
            </label>
          </div>
        ` : `
          <div class="wiz-tag-row">
            ${Object.entries(meta.classicAsi || {}).map(([k, v]) => `<span class="wiz-tag wiz-num">${WIZARD_STAT_LABELS[k]} +${v}</span>`).join("")}
          </div>
        `}
        ${asiWarning ? `<div class="wiz-warn-msg" role="alert">Select distinct ability scores so bonuses do not stack on the same stat.</div>` : ""}
      </div>

      <div class="wiz-list-block">
        <h5 class="wiz-subhead">Racial Traits (${meta.traits.length})</h5>
        <div class="wiz-feature-list">
          ${meta.traits.map((t) => `<div class="wiz-feature-row"><strong>${escapeHtml(t.name)}</strong><p>${escapeHtml(t.desc)}</p></div>`).join("")}
        </div>
      </div>
    </div>
  `;
}

function buildWizStep3ClassHp() {
  const clsMeta = wizGetClassMeta(wizState.charClass);
  const { mods } = wizGetFinalAbilities();
  const hp = wizComputeHp();
  const lvl = wizState.level;
  const subUnlocked = lvl >= (clsMeta.subclassLevel || 3);
  const activeSub = subUnlocked
    ? ((wizState.subclass === "__custom__" ? wizState.customSubclass : wizState.subclass) || "")
    : "";
  const res = typeof clsMeta.resource === "function" ? clsMeta.resource(lvl, mods) : { name: "", max: 0 };
  const unlockedFeatures = (clsMeta.features || []).filter((f) => f.lvl <= lvl);
  const unlockedSubFeatures = activeSub && typeof getSubclassFeaturesUpToLevel === "function"
    ? getSubclassFeaturesUpToLevel(wizState.charClass, activeSub, lvl)
    : [];

  let perLevelRollsHtml = "";
  if (wizState.hpMethod === "rolled" && lvl > 1) {
    const items = [];
    for (let l = 2; l <= lvl; l++) {
      const val = wizState.rolledHpPerLevel[l] || hp.avgPerLvl;
      items.push(`
        <div class="wiz-hp-lvl-chip">
          <label for="wizHpLvl_${l}" class="wiz-num">L${l}</label>
          <input type="number" id="wizHpLvl_${l}" class="wiz-hp-roll-input wiz-num" data-hp-lvl="${l}" min="1" max="${hp.hd}" value="${val}" />
          <button type="button" class="wiz-icon-btn" data-roll-hp-lvl="${l}" aria-label="Roll 1d${hp.hd} for level ${l}" title="Roll 1d${hp.hd}">${WIZ_D20_SVG}</button>
        </div>
      `);
    }
    perLevelRollsHtml = `
      <div class="wiz-hp-rolls-wrap">
        <div class="wiz-panel-head">
          <span class="wiz-hint wiz-num">Levels 2 to ${lvl}: 1d${hp.hd} ${formatSigned(hp.conMod)} CON per level</span>
          <button type="button" class="btn btn-outline btn-xs wiz-btn-icon" id="wizRollAllHpBtn">${WIZ_D20_SVG}<span>Roll all</span></button>
        </div>
        <div class="wiz-hp-rolls-grid">${items.join("")}</div>
      </div>
    `;
  }

  return `
    <div class="wiz-section">
      <div class="wiz-section-head">
        <h4 class="wiz-section-title">Class, Subclass &amp; Hit Points</h4>
      </div>

      <div class="wiz-grid-2">
        <label class="wiz-field">
          <span>Class</span>
          <select id="wizClassSelect" class="wiz-select">
            ${DND_CLASSES.map((c) => `<option value="${escapeHtml(c)}" ${wizState.charClass === c ? "selected" : ""}>${escapeHtml(c)} (d${DND_CLASS_DEFAULTS[c]?.hitDie || 8})</option>`).join("")}
          </select>
        </label>

        <label class="wiz-field">
          <span>Subclass ${subUnlocked ? "" : `(Level ${clsMeta.subclassLevel})`}</span>
          <select id="wizSubclassSelect" class="wiz-select" ${subUnlocked ? "" : "disabled"}>
            ${(clsMeta.subclasses || []).map((sc) => `<option value="${escapeHtml(sc)}" ${wizState.subclass === sc ? "selected" : ""}>${escapeHtml(sc)}</option>`).join("")}
            <option value="__custom__" ${wizState.subclass === "__custom__" ? "selected" : ""}>Custom subclass</option>
          </select>
        </label>
      </div>

      ${subUnlocked && wizState.subclass === "__custom__" ? `
        <label class="wiz-field">
          <span>Custom Subclass</span>
          <input type="text" id="wizCustomSubclassInput" class="wiz-input" value="${escapeHtml(wizState.customSubclass)}" placeholder="Subclass name" />
        </label>
      ` : ""}

      <dl class="wiz-spec-bar">
        <div><dt>Hit Die</dt><dd class="wiz-num">d${hp.hd}</dd></div>
        <div><dt>Saving Throws</dt><dd>${clsMeta.saves.map((s) => WIZARD_STAT_LABELS[s]).join(", ")}</dd></div>
        <div><dt>Class Resource</dt><dd class="wiz-num">${res.name ? `${escapeHtml(res.name)} (${res.max})` : "None"}</dd></div>
        <div><dt>Armor</dt><dd>${escapeHtml(clsMeta.armorProfs.join(", ") || "None")}</dd></div>
      </dl>

      <div class="wiz-panel">
        <div class="wiz-panel-head">
          <div>
            <span class="wiz-panel-label">Hit Points</span>
            <div class="wiz-hint wiz-num">Lvl 1: ${hp.hd} ${formatSigned(hp.conMod)} CON${hp.extraPerLvl ? ` +${hp.extraPerLvl}` : ""}. Lvl 2+: ${wizState.hpMethod === "fixed" ? `avg ${hp.avgPerLvl}` : "rolled"} ${formatSigned(hp.conMod)} CON.</div>
          </div>
          <div class="wiz-metric-box">
            <span>Max HP</span>
            <strong class="wiz-num">${hp.total}</strong>
          </div>
        </div>
        <div class="wiz-seg-group" role="group" aria-label="Hit point calculation method">
          <button type="button" class="wiz-seg-btn ${wizState.hpMethod === "fixed" ? "active" : ""}" data-wiz-hp-method="fixed">Fixed Average</button>
          <button type="button" class="wiz-seg-btn ${wizState.hpMethod === "rolled" ? "active" : ""}" data-wiz-hp-method="rolled">Rolled HP</button>
        </div>
        ${perLevelRollsHtml}
      </div>

      <div class="wiz-list-block">
        <h5 class="wiz-subhead">Class Features through Level ${lvl} (${unlockedFeatures.length})</h5>
        <div class="wiz-feature-list">
          ${unlockedFeatures.map((f) => `<div class="wiz-feature-row"><strong>Lvl ${f.lvl}: ${escapeHtml(f.name)}</strong><p>${escapeHtml(f.desc)}</p></div>`).join("")}
        </div>
      </div>

      ${unlockedSubFeatures.length > 0 ? `
        <div class="wiz-list-block">
          <h5 class="wiz-subhead">${escapeHtml(activeSub)} Features through Level ${lvl} (${unlockedSubFeatures.length})</h5>
          <div class="wiz-feature-list">
            ${unlockedSubFeatures.map((f) => `<div class="wiz-feature-row"><strong>Lvl ${f.lvl}: ${escapeHtml(f.name)}</strong><p>${escapeHtml(f.desc)}</p></div>`).join("")}
          </div>
        </div>
      ` : ""}
    </div>
  `;
}

function buildWizStep4Abilities() {
  const { base, racial, final, mods } = wizGetFinalAbilities();
  const pbSpent = WIZARD_STAT_KEYS.reduce((sum, k) => sum + (WIZARD_POINT_BUY_COSTS[wizState.pointBuy[k]] ?? 0), 0);
  const pbRemaining = 27 - pbSpent;

  const stdCounts = {};
  if (wizState.abilityMethod === "standard") {
    WIZARD_STAT_KEYS.forEach((k) => {
      const v = wizState.standardAssign[k];
      stdCounts[v] = (stdCounts[v] || 0) + 1;
    });
  }
  const hasStdDupes = Object.values(stdCounts).some((c) => c > 1);

  return `
    <div class="wiz-section">
      <div class="wiz-section-head">
        <h4 class="wiz-section-title">Ability Scores</h4>
      </div>

      <div class="wiz-method-bar">
        <div class="wiz-seg-group" role="group" aria-label="Ability score generation method">
          <button type="button" class="wiz-seg-btn ${wizState.abilityMethod === "standard" ? "active" : ""}" data-wiz-ab-method="standard">Standard Array</button>
          <button type="button" class="wiz-seg-btn ${wizState.abilityMethod === "pointbuy" ? "active" : ""}" data-wiz-ab-method="pointbuy">27-Point Buy</button>
          <button type="button" class="wiz-seg-btn ${wizState.abilityMethod === "rolled" ? "active" : ""}" data-wiz-ab-method="rolled">4d6 Drop Lowest</button>
        </div>
        ${wizState.abilityMethod === "standard" ? `<button type="button" class="btn btn-outline btn-xs" id="wizQuickRecStatsBtn">Match ${escapeHtml(wizState.charClass)}</button>` : ""}
        ${wizState.abilityMethod === "pointbuy" ? `<span class="wiz-status-chip wiz-num ${pbRemaining < 0 ? "error" : ""}">Points left: <strong>${pbRemaining}</strong> / 27</span>` : ""}
        ${wizState.abilityMethod === "rolled" ? `<button type="button" class="btn btn-primary btn-xs wiz-btn-icon" id="wizRoll4d6AllBtn">${WIZ_D20_SVG}<span>Roll 6 stats</span></button>` : ""}
      </div>

      ${wizState.abilityMethod === "pointbuy" ? `
        <div class="wiz-pb-table wiz-num">
          <span>Point cost:</span>
          ${Object.entries(WIZARD_POINT_BUY_COSTS).map(([score, cost]) => `<span><strong>${score}</strong>=${cost}</span>`).join("")}
        </div>
      ` : ""}

      ${wizState.abilityMethod === "rolled" ? `
        <div class="wiz-rolled-pool">
          ${wizState.rolledPool.map((p, idx) => {
            const diceHtml = p.dice.map((d, di) => `<span class="wiz-die wiz-num ${di === p.droppedIdx ? "dropped" : ""}">${d}</span>`).join("");
            const assignedStat = WIZARD_STAT_KEYS.find((k) => wizState.rolledAssign[k] === p.id);
            return `
              <div class="wiz-roll-slot ${assignedStat ? "assigned" : ""}">
                <div class="wiz-roll-total wiz-num">${p.total}</div>
                <div class="wiz-roll-dice">${diceHtml}</div>
                <div class="wiz-roll-meta">
                  <span>${assignedStat ? WIZARD_STAT_LABELS[assignedStat] : "Open"}</span>
                  <button type="button" class="wiz-icon-btn" data-wiz-reroll-idx="${idx}" aria-label="Reroll slot ${idx + 1}" title="Reroll">${WIZ_D20_SVG}</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      ` : ""}

      ${hasStdDupes ? `<div class="wiz-warn-msg" role="alert">Assign each Standard Array score (15, 14, 13, 12, 10, 8) to a different ability.</div>` : ""}
      ${wizState.abilityMethod === "pointbuy" && pbRemaining < 0 ? `<div class="wiz-warn-msg" role="alert">Over 27-point budget by ${Math.abs(pbRemaining)} point(s). Lower an ability score to continue.</div>` : ""}

      <div class="wiz-abilities-grid">
        ${WIZARD_STAT_KEYS.map((k) => {
          let controlHtml = "";
          if (wizState.abilityMethod === "standard") {
            controlHtml = `
              <select class="wiz-select wiz-std-select wiz-num" data-wiz-std-stat="${k}" aria-label="${WIZARD_STAT_LABELS[k]} base score">
                ${WIZARD_STANDARD_ARRAY.map((v) => `<option value="${v}" ${base[k] === v ? "selected" : ""}>${v}</option>`).join("")}
              </select>
            `;
          } else if (wizState.abilityMethod === "pointbuy") {
            controlHtml = `
              <div class="wiz-pb-stepper">
                <button type="button" class="wiz-step-mini" data-wiz-pb-stat="${k}" data-delta="-1" aria-label="Decrease ${WIZARD_STAT_LABELS[k]}" ${base[k] <= 8 ? "disabled" : ""}>-</button>
                <strong class="wiz-num">${base[k]}</strong>
                <button type="button" class="wiz-step-mini" data-wiz-pb-stat="${k}" data-delta="1" aria-label="Increase ${WIZARD_STAT_LABELS[k]}" ${base[k] >= 15 ? "disabled" : ""}>+</button>
              </div>
            `;
          } else {
            controlHtml = `
              <select class="wiz-select wiz-roll-assign-select wiz-num" data-wiz-roll-stat="${k}" aria-label="Assign rolled value to ${WIZARD_STAT_LABELS[k]}">
                <option value="">Unassigned</option>
                ${wizState.rolledPool.map((p, idx) => `<option value="${p.id}" ${wizState.rolledAssign[k] === p.id ? "selected" : ""}>#${idx + 1}: ${p.total}</option>`).join("")}
              </select>
            `;
          }
          return `
            <div class="wiz-ability-card">
              <div class="wiz-ab-name">${WIZARD_STAT_LABELS[k]}</div>
              ${controlHtml}
              <div class="wiz-ab-math wiz-num">
                <span>Base ${base[k]}</span>
                <span class="${racial[k] > 0 ? "wiz-ab-racial" : ""}">${racial[k] > 0 ? `+${racial[k]} species` : "+0 species"}</span>
              </div>
              <div class="wiz-ab-final wiz-num">
                <strong>${final[k]}</strong>
                <span class="wiz-ab-mod">${formatSigned(mods[k])}</span>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function buildWizStep5BackgroundSkills() {
  const bgMeta = WIZARD_BACKGROUNDS[wizState.background] || WIZARD_BACKGROUNDS.Soldier;
  const raceMeta = wizGetRaceMeta(wizState.race, wizState.subrace);
  const clsMeta = wizGetClassMeta(wizState.charClass);
  const skillInfo = wizGetSkillBreakdown();
  const { mods } = wizGetFinalAbilities();
  const prof = getProfBonus(wizState.level);
  const remainingPicks = Math.max(0, skillInfo.totalPicksAllowed - skillInfo.validPicked.length);
  const remainingExp = Math.max(0, skillInfo.expertiseAllowed - skillInfo.validExpertise.length);

  const calcSkillBonus = (sk) => {
    let total = mods[sk.stat] || 0;
    if (skillInfo.allProficient.has(sk.key)) total += prof;
    if (skillInfo.validExpertise.includes(sk.key)) total += prof;
    if (!skillInfo.allProficient.has(sk.key) && wizState.charClass === "Bard" && wizState.level >= 2) {
      total += Math.floor(prof / 2);
    }
    return total;
  };

  const passPerc = 10 + calcSkillBonus(WIZARD_SKILLS.find((s) => s.key === "perc"));
  const passInv = 10 + calcSkillBonus(WIZARD_SKILLS.find((s) => s.key === "inv"));
  const passIns = 10 + calcSkillBonus(WIZARD_SKILLS.find((s) => s.key === "ins"));

  const allLangs = Array.from(new Set([...(raceMeta.languages || []), ...(bgMeta.languages || [])]));
  const allTools = Array.from(new Set([...(clsMeta.toolProfs || []), ...(bgMeta.tools || []), ...(raceMeta.profs || [])]));

  return `
    <div class="wiz-section">
      <div class="wiz-section-head">
        <h4 class="wiz-section-title">Background &amp; Proficiencies</h4>
      </div>

      <div class="wiz-grid-2">
        <label class="wiz-field">
          <span>Background</span>
          <select id="wizBgSelect" class="wiz-select">
            ${Object.keys(WIZARD_BACKGROUNDS).map((bg) => `<option value="${escapeHtml(bg)}" ${wizState.background === bg ? "selected" : ""}>${escapeHtml(bg)}</option>`).join("")}
          </select>
        </label>
        <div class="wiz-panel wiz-panel-tight">
          <strong class="wiz-panel-label">${escapeHtml(bgMeta.feature.name)}</strong>
          <p class="wiz-hint">${escapeHtml(bgMeta.feature.desc)}</p>
        </div>
      </div>

      <div class="wiz-skill-counters">
        <div class="wiz-inline-actions">
          <span class="wiz-status-chip wiz-num ${remainingPicks === 0 ? "ok" : "pending"}">
            Skill picks: <strong>${skillInfo.validPicked.length} / ${skillInfo.totalPicksAllowed}</strong>
          </span>
          ${skillInfo.expertiseAllowed > 0 ? `
            <span class="wiz-status-chip wiz-num ${remainingExp === 0 ? "ok" : "pending"}">
              Expertise: <strong>${skillInfo.validExpertise.length} / ${skillInfo.expertiseAllowed}</strong>
            </span>
          ` : ""}
        </div>
        <div class="wiz-passives-strip wiz-num">
          <span>Passive Perc <strong>${passPerc}</strong></span>
          <span>Inv <strong>${passInv}</strong></span>
          <span>Ins <strong>${passIns}</strong></span>
        </div>
      </div>

      <div class="wiz-skills-grid">
        ${WIZARD_SKILLS.map((sk) => {
          const fromRace = skillInfo.fixedRace.has(sk.key);
          const fromBg = skillInfo.fixedBg.has(sk.key);
          const isFixed = fromRace || fromBg;
          const isPicked = skillInfo.validPicked.includes(sk.key);
          const isProf = isFixed || isPicked;
          const isExp = skillInfo.validExpertise.includes(sk.key);
          const isClassChoice = skillInfo.classChoices.has(sk.key) || (raceMeta.bonusSkillPicks > 0);
          const bonus = calcSkillBonus(sk);
          const disablePick = !isPicked && (isFixed || remainingPicks <= 0 || !isClassChoice);
          return `
            <div class="wiz-skill-row ${isProf ? "proficient" : ""} ${!isClassChoice && !isFixed ? "non-class" : ""}">
              <label class="wiz-skill-main">
                <input type="checkbox" class="wiz-skill-cb" data-wiz-skill="${sk.key}" ${isProf ? "checked" : ""} ${isFixed || disablePick ? "disabled" : ""} />
                <span class="wiz-skill-name">${escapeHtml(sk.label)}</span>
                <small class="wiz-skill-stat">${WIZARD_STAT_LABELS[sk.stat]}</small>
                ${fromRace ? `<span class="wiz-src-tag race">Species</span>` : ""}
                ${fromBg ? `<span class="wiz-src-tag bg">BG</span>` : ""}
              </label>
              <div class="wiz-skill-right">
                ${skillInfo.expertiseAllowed > 0 && isProf ? `
                  <label class="wiz-exp-toggle" title="Expertise (2x proficiency)">
                    <input type="checkbox" class="wiz-exp-cb" data-wiz-exp="${sk.key}" ${isExp ? "checked" : ""} ${!isExp && remainingExp <= 0 ? "disabled" : ""} />
                    <span>Exp</span>
                  </label>
                ` : ""}
                <strong class="wiz-skill-bonus wiz-num">${formatSigned(bonus)}</strong>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <div class="wiz-grid-2">
        <div class="wiz-panel wiz-panel-tight">
          <div class="wiz-hint"><strong>Languages:</strong> ${escapeHtml(allLangs.join(", "))}</div>
          <div class="wiz-hint"><strong>Tools &amp; Arms:</strong> ${escapeHtml(allTools.join(", ") || "Standard class proficiencies")}</div>
        </div>
        <label class="wiz-field">
          <span>Additional Languages or Tools</span>
          <input type="text" id="wizExtraLanguages" class="wiz-input" value="${escapeHtml(wizState.extraLanguages)}" placeholder="Languages or tools (optional)" />
        </label>
      </div>
    </div>
  `;
}

function buildWizStep6Spellcasting() {
  const prof = wizGetEffectiveCasterProfile();
  const isCaster = prof.role !== "none";
  const allSpells = isCaster ? wizGetAllAvailableSpells() : [];
  const q = (wizState.spellSearch || "").toLowerCase().trim();
  const targetClsLower = (prof.spellListClass || wizState.charClass || "").toLowerCase();

  const selectedSet = new Set(wizState.selectedSpells || []);
  const selectedCantrips = allSpells.filter((s) => selectedSet.has(s.name) && s._lvlNum === 0).length;
  const selectedLeveled = allSpells.filter((s) => selectedSet.has(s.name) && s._lvlNum > 0).length;

  const filteredSpells = allSpells.filter((s) => {
    const isSubBonus = prof.subclassSpellSet && prof.subclassSpellSet.has(normalizeSpellLookupKey(s.name));
    if (!isSubBonus && s._lvlNum > Math.max(1, prof.maxSpellLevel)) return false;
    if (wizState.spellFilterClassOnly) {
      const tag = String(s.classesTag || s.classes || "").toLowerCase();
      if (!isSubBonus && tag && !tag.includes(targetClsLower)) return false;
    }
    if (wizState.spellFilterLevel === "cantrip" && s._lvlNum !== 0) return false;
    if (wizState.spellFilterLevel !== "all" && wizState.spellFilterLevel !== "cantrip" && String(s._lvlNum) !== wizState.spellFilterLevel) return false;
    if (q && !(s.name || "").toLowerCase().includes(q) && !(s.schoolTag || "").toLowerCase().includes(q) && !(isSubBonus && (prof.activeSub || "").toLowerCase().includes(q))) return false;
    return true;
  }).slice(0, 60);

  const subSpellBanner = prof.subclassSpells.length > 0 ? `
        <div class="wiz-panel wiz-panel-tight">
          <div class="wiz-hint"><strong>${escapeHtml(prof.activeSub)} Spells (auto-included through Lvl ${wizState.level}):</strong> ${prof.subclassSpells.map((s) => `${escapeHtml(s.spell)} (Lvl ${s.unlockLevel})`).join(", ")}</div>
        </div>
  ` : "";

  return `
    <div class="wiz-section">
      <div class="wiz-section-head">
        <h4 class="wiz-section-title">Spellcasting &amp; Grimoire</h4>
      </div>

      <div class="wiz-grid-2">
        <label class="wiz-field">
          <span>Progression</span>
          <select id="wizCasterOverride" class="wiz-select">
            <option value="auto" ${wizState.casterOverride === "auto" ? "selected" : ""}>Auto (${escapeHtml(prof.autoRole)})</option>
            <option value="full" ${wizState.casterOverride === "full" ? "selected" : ""}>Full Caster</option>
            <option value="half" ${wizState.casterOverride === "half" ? "selected" : ""}>Half Caster (Paladin, Ranger)</option>
            <option value="half_ceil" ${wizState.casterOverride === "half_ceil" ? "selected" : ""}>Half Caster Rounded Up (Artificer)</option>
            <option value="third" ${wizState.casterOverride === "third" ? "selected" : ""}>Third Caster (EK, AT)</option>
            <option value="pact" ${wizState.casterOverride === "pact" ? "selected" : ""}>Pact Magic (Warlock)</option>
            <option value="none" ${wizState.casterOverride === "none" ? "selected" : ""}>Non-Caster</option>
          </select>
        </label>

        ${isCaster ? `
          <label class="wiz-field">
            <span>Spellcasting Ability</span>
            <select id="wizSpellAbilityOverride" class="wiz-select">
              <option value="" ${!wizState.spellAbilityOverride ? "selected" : ""}>Class Default (${escapeHtml(prof.spellAbility || "INT")})</option>
              <option value="INT" ${wizState.spellAbilityOverride === "INT" ? "selected" : ""}>Intelligence (INT)</option>
              <option value="WIS" ${wizState.spellAbilityOverride === "WIS" ? "selected" : ""}>Wisdom (WIS)</option>
              <option value="CHA" ${wizState.spellAbilityOverride === "CHA" ? "selected" : ""}>Charisma (CHA)</option>
            </select>
          </label>
        ` : `<div class="wiz-panel wiz-panel-tight"><span class="wiz-hint"><strong>${escapeHtml(wizState.charClass)}</strong> has no spellcasting at level ${wizState.level}. Skip this step or override progression.</span></div>`}
      </div>

      ${isCaster ? `
        <dl class="wiz-spec-bar">
          <div><dt>Spell Save DC</dt><dd class="wiz-num">${prof.spellDc}</dd></div>
          <div><dt>Spell Attack</dt><dd class="wiz-num">${formatSigned(prof.spellAtk)}</dd></div>
          <div><dt>Max Level</dt><dd class="wiz-num">${prof.maxSpellLevel > 0 ? `Level ${prof.maxSpellLevel}` : "Cantrips"}</dd></div>
          <div><dt>${prof.role === "pact" ? "Pact Slots" : "Prepared / Known"}</dt><dd class="wiz-num">${prof.role === "pact" ? `${prof.pact.slots} x Lvl ${prof.pact.level} (SR)` : (prof.preparedMax > 0 ? `${prof.preparedMax} prepared` : `${prof.spellsKnownCap} known`)}</dd></div>
        </dl>

        ${prof.role !== "pact" ? `
          <div class="wiz-tag-row">
            ${prof.slots.map((cnt, i) => cnt > 0 ? `<span class="wiz-tag wiz-num">Lvl ${i + 1}: ${cnt}</span>` : "").join("") || `<span class="wiz-hint">No leveled spell slots at level ${wizState.level}.</span>`}
          </div>
        ` : ""}

        ${subSpellBanner}

        <div class="wiz-spell-picker-bar">
          <input type="search" id="wizSpellSearch" class="wiz-input" value="${escapeHtml(wizState.spellSearch)}" placeholder="Search spells by name or school" aria-label="Search spells" />
          <select id="wizSpellLvlFilter" class="wiz-select wiz-sel-compact" aria-label="Filter spells by level">
            <option value="all" ${wizState.spellFilterLevel === "all" ? "selected" : ""}>All levels</option>
            <option value="cantrip" ${wizState.spellFilterLevel === "cantrip" ? "selected" : ""}>Cantrips</option>
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].filter((l) => l <= prof.maxSpellLevel).map((l) => `<option value="${l}" ${wizState.spellFilterLevel === String(l) ? "selected" : ""}>Level ${l}</option>`).join("")}
          </select>
          <label class="wiz-inline-cb">
            <input type="checkbox" id="wizSpellClassOnlyCb" ${wizState.spellFilterClassOnly ? "checked" : ""} />
            <span>${escapeHtml(prof.spellListClass || wizState.charClass)}${prof.subclassSpells.length ? " + subclass" : ""} list</span>
          </label>
          <button type="button" class="btn btn-outline btn-xs" id="wizAutoPickSpellsBtn">Pick starters</button>
        </div>

        <div class="wiz-inline-actions">
          <span class="wiz-status-chip wiz-num">Cantrips: <strong>${selectedCantrips}</strong>${prof.cantripCap ? ` / ${prof.cantripCap}` : ""}</span>
          <span class="wiz-status-chip wiz-num">Leveled: <strong>${selectedLeveled}</strong>${prof.spellsKnownCap ? ` / ${prof.spellsKnownCap}` : ""}</span>
        </div>

        <div class="wiz-spell-list">
          ${filteredSpells.length === 0 ? `
            <div class="wiz-empty-state">
              <p>No spells match the current search and class filter.</p>
              <button type="button" class="btn btn-outline btn-xs" id="wizClearSpellFilterBtn">Show all classes &amp; levels</button>
            </div>
          ` : filteredSpells.map((sp) => {
            const isSel = selectedSet.has(sp.name);
            const isSubBonus = prof.subclassSpellSet && prof.subclassSpellSet.has(normalizeSpellLookupKey(sp.name));
            return `
              <label class="wiz-spell-item ${isSel ? "selected" : ""}">
                <input type="checkbox" class="wiz-spell-cb" data-wiz-spell="${escapeHtml(sp.name)}" ${isSel ? "checked" : ""} />
                <div class="wiz-spell-info">
                  <strong>${escapeHtml(sp.name)}</strong>
                  <span>${escapeHtml(sp.levelTag || (sp._lvlNum === 0 ? "Cantrip" : `Level ${sp._lvlNum}`))} &middot; ${escapeHtml(sp.schoolTag || "")}${isSubBonus ? ` &middot; ${escapeHtml(prof.activeSub)}` : ""}</span>
                </div>
              </label>
            `;
          }).join("")}
        </div>
      ` : ""}
    </div>
  `;
}

function wizBuildPreviewInventory(clsMeta, bgMeta, acInfo) {
  const items = [];
  if (acInfo.armor && acInfo.armor.weight > 0) {
    items.push({ name: acInfo.armor.label.split(" (")[0], qty: 1, weight: acInfo.armor.weight, equipped: true });
  }
  if (acInfo.shieldApplies) {
    items.push({ name: "Shield", qty: 1, weight: 6, equipped: true });
  }
  if (wizState.equipMode === "package") {
    (clsMeta.starterWeapons || []).forEach((w) => {
      if (w.weight > 0) items.push({ name: w.name, qty: 1, weight: w.weight, equipped: true });
      if (w.ammoName) items.push({ name: `${w.ammoName} (Quiver/Case)`, qty: w.ammoQty || 20, weight: 0.05, equipped: true });
    });
    (clsMeta.extraGear || []).forEach((g) => items.push({ ...g }));
    (WIZARD_PACKS[wizState.packName] || []).forEach((p) => items.push({ ...p, equipped: true }));
    (bgMeta.gear || []).forEach((g) => items.push({ name: g, qty: 1, weight: 1, equipped: false }));
  }
  return items;
}

function buildWizStep7EquipmentAc() {
  const clsMeta = wizGetClassMeta(wizState.charClass);
  const bgMeta = WIZARD_BACKGROUNDS[wizState.background] || WIZARD_BACKGROUNDS.Soldier;
  const acInfo = wizComputeAc();
  const weapons = clsMeta.starterWeapons || [];
  const invPreview = wizBuildPreviewInventory(clsMeta, bgMeta, acInfo);
  const totalWeight = invPreview.reduce((sum, it) => sum + ((parseFloat(it.qty) || 1) * (parseFloat(it.weight) || 0)), 0);

  return `
    <div class="wiz-section">
      <div class="wiz-section-head">
        <h4 class="wiz-section-title">Equipment, Weapons &amp; AC</h4>
      </div>

      <div class="wiz-method-bar">
        <div class="wiz-seg-group" role="group" aria-label="Starting equipment mode">
          <button type="button" class="wiz-seg-btn ${wizState.equipMode === "package" ? "active" : ""}" data-wiz-equip-mode="package">Starting Package</button>
          <button type="button" class="wiz-seg-btn ${wizState.equipMode === "gold" ? "active" : ""}" data-wiz-equip-mode="gold">Starting Gold (${clsMeta.goldDice} x ${clsMeta.goldMult} gp)</button>
        </div>
        <div class="wiz-metric-box">
          <span>Armor Class</span>
          <strong class="wiz-num">${acInfo.ac}</strong>
        </div>
      </div>

      ${wizState.equipMode === "gold" ? `
        <div class="wiz-panel wiz-gold-panel">
          <label class="wiz-field">
            <span>Starting Gold (gp)</span>
            <input type="number" id="wizStartingGoldInput" class="wiz-input wiz-num-md wiz-num" min="0" value="${wizState.startingGoldGp}" />
          </label>
          <div class="wiz-inline-actions">
            <button type="button" class="btn btn-primary btn-xs wiz-btn-icon" id="wizRollGoldBtn">${WIZ_D20_SVG}<span>Roll ${escapeHtml(clsMeta.goldDice)} x ${clsMeta.goldMult} gp</span></button>
            <button type="button" class="btn btn-outline btn-xs" id="wizAvgGoldBtn">Average (${clsMeta.goldAvg} gp)</button>
          </div>
        </div>
      ` : `
        <div class="wiz-grid-2">
          <label class="wiz-field">
            <span>Adventuring Pack</span>
            <select id="wizPackSelect" class="wiz-select">
              ${Object.keys(WIZARD_PACKS).map((pk) => `<option value="${escapeHtml(pk)}" ${wizState.packName === pk ? "selected" : ""}>${escapeHtml(pk)}</option>`).join("")}
            </select>
          </label>
          <div class="wiz-panel wiz-panel-tight">
            <div class="wiz-hint wiz-num"><strong>Background Coin:</strong> ${bgMeta.gp} gp</div>
            <div class="wiz-hint"><strong>Background Gear:</strong> ${escapeHtml(bgMeta.gear.join(", "))}</div>
          </div>
        </div>
      `}

      <div class="wiz-grid-2">
        <label class="wiz-field">
          <span>Armor or Unarmored Rule</span>
          <select id="wizArmorSelect" class="wiz-select">
            ${WIZARD_ARMOR_CATALOG.map((a) => `<option value="${a.id}" ${wizState.armorId === a.id ? "selected" : ""}>${escapeHtml(a.label)}</option>`).join("")}
          </select>
        </label>
        <div class="wiz-field">
          <span>Shield</span>
          <label class="wiz-inline-cb wiz-shield-toggle">
            <input type="checkbox" id="wizUseShieldCb" ${wizState.useShield ? "checked" : ""} />
            <span>Equip shield (+2 AC, 6 lbs)</span>
          </label>
          <small class="wiz-hint">${escapeHtml(acInfo.note)}</small>
        </div>
      </div>

      ${wizState.equipMode === "package" ? `
        <div class="wiz-list-block">
          <h5 class="wiz-subhead">Bound Weapons (${weapons.length}) &middot; Inventory ${invPreview.length} items (${totalWeight.toFixed(1)} lbs)</h5>
          <div class="wiz-feature-list">
            ${weapons.map((w) => `
              <div class="wiz-feature-row">
                <strong>${escapeHtml(w.name)}</strong>
                <p class="wiz-num">${escapeHtml(w.dmg)} ${escapeHtml(w.type)}${w.notes ? `, ${escapeHtml(w.notes)}` : ""}${w.ammoName ? `. Ammo tracker: ${escapeHtml(w.ammoName)} (${w.ammoQty})` : ""}</p>
              </div>
            `).join("")}
          </div>
        </div>
      ` : `<div class="wiz-hint wiz-num">Inventory items seeded from armor/shield: ${invPreview.length} (${totalWeight.toFixed(1)} lbs).</div>`}
    </div>
  `;
}

function buildWizStep8Review() {
  const { final, mods } = wizGetFinalAbilities();
  const hp = wizComputeHp();
  const acInfo = wizComputeAc();
  const raceMeta = wizGetRaceMeta(wizState.race, wizState.subrace);
  const clsMeta = wizGetClassMeta(wizState.charClass);
  const caster = wizGetEffectiveCasterProfile();
  const skillInfo = wizGetSkillBreakdown();
  const prof = getProfBonus(wizState.level);
  const activeSub = (wizState.subclass === "__custom__" ? wizState.customSubclass : wizState.subclass) || "";
  const counters = wizState.extraCounters || [];
  const mergedSpellCount = new Set([
    ...(wizState.selectedSpells || []).map((n) => normalizeSpellLookupKey(n)),
    ...(caster.subclassSpells || []).map((s) => normalizeSpellLookupKey(s.spell))
  ]).size;

  return `
    <div class="wiz-section">
      <div class="wiz-section-head">
        <h4 class="wiz-section-title">Details &amp; Final Review</h4>
      </div>

      <div class="wiz-grid-2">
        <label class="wiz-field">
          <span>Personality Traits</span>
          <textarea id="wizPersonalityTraits" class="wiz-textarea" rows="2" placeholder="Mannerisms and habits">${escapeHtml(wizState.personalityTraits)}</textarea>
        </label>
        <label class="wiz-field">
          <span>Ideals</span>
          <textarea id="wizIdeals" class="wiz-textarea" rows="2" placeholder="Beliefs and principles">${escapeHtml(wizState.ideals)}</textarea>
        </label>
        <label class="wiz-field">
          <span>Bonds</span>
          <textarea id="wizBonds" class="wiz-textarea" rows="2" placeholder="Allies, oaths, or ties">${escapeHtml(wizState.bonds)}</textarea>
        </label>
        <label class="wiz-field">
          <span>Flaws</span>
          <textarea id="wizFlaws" class="wiz-textarea" rows="2" placeholder="Weaknesses or fears">${escapeHtml(wizState.flaws)}</textarea>
        </label>
      </div>

      <label class="wiz-field">
        <span>Backstory &amp; Notes</span>
        <textarea id="wizBackstory" class="wiz-textarea" rows="2" placeholder="Backstory and campaign notes">${escapeHtml(wizState.backstory)}</textarea>
      </label>

      <div class="wiz-panel">
        <div class="wiz-panel-head">
          <span class="wiz-panel-label">Custom Counters (${counters.length})</span>
          <button type="button" class="btn btn-outline btn-xs" id="wizAddCounterBtn">+ Add counter</button>
        </div>
        ${counters.length === 0 ? `<div class="wiz-hint">Optional trackers for Luck points, Superiority dice, or consumables. Ammo counters link automatically in Step 7.</div>` : `
          <div class="wiz-counters-list">
            ${counters.map((c, idx) => `
              <div class="wiz-counter-row" data-counter-idx="${idx}">
                <input type="text" class="wiz-input wiz-counter-name" data-counter-idx="${idx}" value="${escapeHtml(c.name)}" placeholder="Counter name" aria-label="Counter name" />
                <input type="number" class="wiz-input wiz-num-sm wiz-num wiz-counter-max" data-counter-idx="${idx}" min="1" value="${c.max}" aria-label="Max uses" />
                <select class="wiz-select wiz-sel-compact wiz-counter-rest" data-counter-idx="${idx}" aria-label="Recovery schedule">
                  <option value="short" ${c.restType === "short" ? "selected" : ""}>Short Rest</option>
                  <option value="long" ${!c.restType || c.restType === "long" ? "selected" : ""}>Long Rest</option>
                  <option value="manual" ${c.restType === "manual" ? "selected" : ""}>Manual</option>
                </select>
                <button type="button" class="wiz-icon-btn wiz-counter-del" data-del-counter="${idx}" aria-label="Remove counter">&times;</button>
              </div>
            `).join("")}
          </div>
        `}
      </div>

      <div class="wiz-review-card">
        <h5 class="wiz-subhead">Character Summary</h5>
        <dl class="wiz-review-grid">
          <div><dt>Name</dt><dd>${escapeHtml(wizState.charName || "Untitled Character")}</dd></div>
          <div><dt>Species</dt><dd>${escapeHtml(wizState.subrace || wizState.race)} (${raceMeta.size}, ${raceMeta.speed} ft.)</dd></div>
          <div><dt>Class</dt><dd class="wiz-num">Lvl ${wizState.level} ${escapeHtml(wizState.charClass)}${wizState.level >= clsMeta.subclassLevel && activeSub ? ` (${escapeHtml(activeSub)})` : ""}</dd></div>
          <div><dt>Background</dt><dd>${escapeHtml(wizState.background)}, ${escapeHtml(wizState.alignment)}</dd></div>
          <div><dt>Hit Points</dt><dd class="wiz-num">${hp.total} HP (${wizState.level}d${hp.hd})</dd></div>
          <div><dt>Armor Class</dt><dd class="wiz-num">AC ${acInfo.ac} (${escapeHtml(acInfo.note)})</dd></div>
          <div><dt>Init / Prof</dt><dd class="wiz-num">${formatSigned(mods.dex)} / ${formatSigned(prof)}</dd></div>
          <div><dt>Saving Throws</dt><dd>${clsMeta.saves.map((s) => WIZARD_STAT_LABELS[s]).join(", ")}</dd></div>
          <div><dt>Abilities</dt><dd class="wiz-num">${WIZARD_STAT_KEYS.map((k) => `${WIZARD_STAT_LABELS[k]} ${final[k]}`).join(" · ")}</dd></div>
          <div><dt>Skills</dt><dd class="wiz-num">${skillInfo.allProficient.size} prof${skillInfo.validExpertise.length ? `, ${skillInfo.validExpertise.length} exp` : ""}</dd></div>
          ${caster.role !== "none" ? `<div><dt>Spellcasting</dt><dd class="wiz-num">${escapeHtml(caster.spellAbility)}, DC ${caster.spellDc}, ${formatSigned(caster.spellAtk)}, ${mergedSpellCount} spells</dd></div>` : ""}
          <div><dt>Wealth &amp; Gear</dt><dd class="wiz-num">${wizState.equipMode === "gold" ? `${wizState.startingGoldGp} gp` : `${(WIZARD_BACKGROUNDS[wizState.background]?.gp || 10)} gp, ${escapeHtml(wizState.packName)}`}</dd></div>
        </dl>
      </div>
    </div>
  `;
}

function commitCharacterFromWizard() {
  if (!wizState) return;

  const { final, mods } = wizGetFinalAbilities();
  const raceMeta = wizGetRaceMeta(wizState.race, wizState.subrace);
  const clsMeta = wizGetClassMeta(wizState.charClass);
  const bgMeta = WIZARD_BACKGROUNDS[wizState.background] || WIZARD_BACKGROUNDS.Soldier;
  const hp = wizComputeHp();
  const acInfo = wizComputeAc();
  const caster = wizGetEffectiveCasterProfile();
  const skillInfo = wizGetSkillBreakdown();
  const lvl = Math.min(20, Math.max(1, parseInt(wizState.level, 10) || 1));
  const activeSub = (lvl >= (clsMeta.subclassLevel || 3))
    ? ((wizState.subclass === "__custom__" ? wizState.customSubclass : wizState.subclass) || "")
    : "";

  // Allocate a fresh roster entry before writing fields so prior characters stay untouched.
  resetSheet();

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === "checkbox") el.checked = !!val;
    else setFieldInputValue(el, val ?? "");
  };

  const charName = (wizState.charName || "").trim() || "Untitled Character";
  setVal("charName", charName);
  setVal("charClass", wizState.charClass);
  setVal("charSubclass", activeSub);
  setVal("charRace", wizState.subrace || wizState.race);
  setVal("charBackground", wizState.background);
  setVal("charAlignment", wizState.alignment);
  setVal("charLevel", lvl);
  setVal("charExp", wizState.advancement === "milestone" ? "Milestone" : String(WIZARD_XP_THRESHOLDS[Math.min(19, lvl - 1)]));
  setVal("charSpeed", raceMeta.speed);
  setVal("charSenses", raceMeta.senses || "");
  setVal("charResistances", raceMeta.resistances || "");

  myCharacterAvatar = wizState.avatarDataUrl || "";
  myClassLevels = [{ className: wizState.charClass, subclass: activeSub, hitDie: hp.hd, level: lvl }];

  setVal("hitDieSize", String(hp.hd));
  setVal("hitDiceMax", lvl);
  setVal("hitDiceCur", lvl);
  lastSyncedHitDiceLevel = lvl;
  setVal("maxHp", hp.total);
  setVal("curHp", hp.total);
  setVal("ac", acInfo.ac);
  setVal("armorWornNote", acInfo.note);

  WIZARD_STAT_KEYS.forEach((k) => {
    setVal(`attr_${k}`, final[k]);
    setVal(`save_${k}`, clsMeta.saves.includes(k));
  });

  WIZARD_SKILLS.forEach((sk) => {
    setVal(`cb_${sk.key}_p`, skillInfo.allProficient.has(sk.key));
    setVal(`cb_${sk.key}_e`, skillInfo.validExpertise.includes(sk.key));
  });
  setVal("jackOfAllTradesCb", wizState.charClass === "Bard" && lvl >= 2);

  const langs = Array.from(new Set([...(raceMeta.languages || []), ...(bgMeta.languages || [])]));
  if (wizState.extraLanguages.trim()) langs.push(wizState.extraLanguages.trim());
  const tools = Array.from(new Set([...(clsMeta.toolProfs || []), ...(bgMeta.tools || []), ...(raceMeta.profs || [])]));
  const otherProfsLines = [
    `Armor: ${clsMeta.armorProfs.join(", ") || "None"}`,
    `Weapons: ${clsMeta.weaponProfs.join(", ") || "None"}`,
    tools.length ? `Tools & Other: ${tools.join(", ")}` : "",
    `Languages: ${langs.join(", ") || "Common"}`
  ].filter(Boolean);
  setVal("otherProfs", otherProfsLines.join("\n"));

  const res = typeof clsMeta.resource === "function" ? clsMeta.resource(lvl, mods) : { name: "", max: 0, restType: "long" };
  if (res.name && res.max > 0) {
    setVal("classResourceName", res.name);
    setVal("classPtsMax", res.max);
    setVal("classPtsCur", res.max);
    setVal("classPtsRestType", res.restType || "long");
  }

  const seededTraits = [];
  (raceMeta.traits || []).forEach((t) => {
    seededTraits.push({ name: t.name, type: "Racial Trait", desc: t.desc, maxUses: t.maxUses || 0, curUses: t.maxUses || 0, restType: t.restType || "long" });
  });
  (clsMeta.features || []).filter((f) => f.lvl <= lvl).forEach((f) => {
    seededTraits.push({ name: f.name, type: "Class Feature", desc: f.desc, maxUses: f.maxUses || 0, curUses: f.maxUses || 0, restType: f.restType || "long" });
  });
  if (activeSub && typeof getSubclassFeaturesUpToLevel === "function") {
    const seenTraitNames = new Set(seededTraits.map((t) => (t.name || "").toLowerCase()));
    getSubclassFeaturesUpToLevel(wizState.charClass, activeSub, lvl).forEach((f) => {
      if (seenTraitNames.has(f.name.toLowerCase())) return;
      seenTraitNames.add(f.name.toLowerCase());
      seededTraits.push({
        name: f.name,
        type: `${activeSub} (Lvl ${f.lvl})`,
        desc: f.desc,
        maxUses: f.maxUses || 0,
        curUses: f.maxUses || 0,
        restType: f.restType || "long"
      });
    });
  }
  if (bgMeta.feature) {
    seededTraits.push({ name: bgMeta.feature.name, type: "Background Feature", desc: bgMeta.feature.desc, maxUses: 0, curUses: 0, restType: "long" });
  }
  myCharacterTraits = seededTraits;

  if (caster.role !== "none" || (caster.subclassSpells && caster.subclassSpells.length > 0)) {
    if (caster.role !== "none") {
      setVal("spellAbility", caster.spellAbility || "INT");
      setVal("autoCalcSpellStatsCb", true);
      setVal("spellDc", String(caster.spellDc));
      setVal("spellAtkBonus", formatSigned(caster.spellAtk));
      setVal("preparedMax", caster.preparedMax || 0);

      if (caster.role === "pact") {
        setVal("pactSlotLevel", String(caster.pact.level || 1));
        setVal("pactSlotsMax", caster.pact.slots || 0);
        setVal("pactSlotsCur", caster.pact.slots || 0);
      } else {
        const slotFields = {};
        caster.slots.forEach((cnt, idx) => {
          slotFields[`slot${idx + 1}_max`] = cnt;
          slotFields[`slot${idx + 1}_cur`] = cnt;
        });
        renderSpellSlotGrid(slotFields);
        caster.slots.forEach((cnt, idx) => {
          setVal(`slot${idx + 1}_max`, cnt);
          setVal(`slot${idx + 1}_cur`, cnt);
        });
      }
    }

    const allSpells = wizGetAllAvailableSpells();
    const byName = new Map(allSpells.map((s) => [s.name, s]));
    const byNormName = new Map(allSpells.map((s) => [normalizeSpellLookupKey(s.name), s]));
    const addedSpellKeys = new Set();
    const committedSpells = [];

    const pushSpellObj = (sp, forcePrepared = false) => {
      if (!sp) return;
      const key = normalizeSpellLookupKey(sp.name);
      if (!key || addedSpellKeys.has(key)) return;
      addedSpellKeys.add(key);
      committedSpells.push({
        name: sp.name,
        type: sp.levelTag || (sp._lvlNum === 0 ? "Cantrip" : `Level ${sp._lvlNum}`),
        casting_time: sp.casting_time || "1 Action",
        range: sp.range || "Self",
        duration: sp.duration || "Instantaneous",
        desc: Array.isArray(sp.desc) ? sp.desc.join("\n\n") : (sp.desc || ""),
        prepared: forcePrepared || sp._lvlNum > 0
      });
    };

    (wizState.selectedSpells || []).forEach((name) => {
      pushSpellObj(byName.get(name) || byNormName.get(normalizeSpellLookupKey(name)));
    });

    (caster.subclassSpells || []).forEach((entry) => {
      const key = normalizeSpellLookupKey(entry.spell);
      const matched = byNormName.get(key);
      if (matched) {
        pushSpellObj(matched, true);
      } else if (!addedSpellKeys.has(key)) {
        addedSpellKeys.add(key);
        const inferredSpellLvl = Math.max(1, Math.min(5, Math.ceil((entry.unlockLevel || 1) / 2)));
        committedSpells.push({
          name: entry.spell,
          type: `Level ${inferredSpellLvl}`,
          casting_time: "1 Action",
          range: "Self",
          duration: "Instantaneous",
          desc: `Bonus spell granted by ${caster.activeSub} at level ${entry.unlockLevel}.`,
          prepared: true
        });
      }
    });

    myCharacterSpells = committedSpells;
  }

  const customRes = [];
  const weapons = [];
  const invItems = wizBuildPreviewInventory(clsMeta, bgMeta, acInfo);

  if (wizState.equipMode === "gold") {
    setVal("coin_gp", Math.max(0, parseInt(wizState.startingGoldGp, 10) || 0));
  } else {
    setVal("coin_gp", bgMeta.gp || 10);
    (clsMeta.starterWeapons || []).forEach((w) => {
      weapons.push({
        name: w.name,
        ability: w.ability || "str",
        prof: w.prof !== false,
        magic: 0,
        atk: "",
        dmg: w.dmg || "1d6",
        type: w.type || "Slashing",
        notes: w.notes || "",
        ammoResName: w.ammoName || ""
      });
      if (w.ammoName) {
        customRes.push({ name: w.ammoName, cur: w.ammoQty || 20, max: w.ammoQty || 20, restType: "manual" });
      }
    });
  }

  (wizState.extraCounters || []).forEach((c) => {
    const cleanName = (c.name || "").trim();
    if (!cleanName) return;
    const maxVal = Math.max(1, parseInt(c.max, 10) || 1);
    customRes.push({ name: cleanName, cur: maxVal, max: maxVal, restType: c.restType || "long" });
  });

  if (weapons.length > 0) {
    while (weapons.length < 2) {
      weapons.push({ name: "", ability: "str", prof: true, magic: 0, atk: "", dmg: "", type: "", notes: "", ammoResName: "" });
    }
    myCharacterWeapons = weapons;
  }
  myStructuredInventory = invItems;
  myCustomResources = customRes;

  setVal("traits", wizState.personalityTraits || "");
  setVal("ideals", wizState.ideals || "");
  setVal("bonds", wizState.bonds || "");
  setVal("flaws", wizState.flaws || "");
  setVal("backstory", wizState.backstory || "");
  if (wizState.playerName.trim()) {
    setVal("campaignNotes", `Player: ${wizState.playerName.trim()}`);
  }

  renderAvatar();
  renderCustomResources();
  renderWeapons();
  renderStructuredInventory();
  renderMySpells();
  renderMyTraits();
  recalculateAll();
  updateWealthAndEncumbrance();
  saveSheet(true);

  closeCharWizard();
  switchMainTab("tab-combat");
  showStatus(`Created ${charName} (Lvl ${lvl} ${wizState.charClass})`, { duration: 4000 });
}

function initCharWizard() {
  const choiceModal = document.getElementById("newCharChoiceModal");
  document.getElementById("closeNewCharChoiceModal")?.addEventListener("click", () => closeModal("newCharChoiceModal"));
  document.getElementById("chooseGuidedWizardBtn")?.addEventListener("click", () => {
    closeModal("newCharChoiceModal");
    openCharWizard();
  });
  document.getElementById("chooseBlankSheetBtn")?.addEventListener("click", () => {
    closeModal("newCharChoiceModal");
    resetSheet();
  });
  choiceModal?.addEventListener("click", (e) => {
    if (e.target === choiceModal) closeModal("newCharChoiceModal");
  });

  const wizModal = document.getElementById("charWizardModal");
  if (!wizModal) return;

  document.getElementById("closeCharWizardBtn")?.addEventListener("click", closeCharWizard);
  wizModal.addEventListener("click", (e) => {
    if (e.target === wizModal) closeCharWizard();
  });

  document.getElementById("wizToggleSummaryBtn")?.addEventListener("click", (e) => {
    const summary = document.getElementById("wizLiveSummary");
    if (!summary) return;
    const isOpen = summary.classList.toggle("mobile-open");
    e.currentTarget.setAttribute("aria-expanded", String(isOpen));
  });

  document.getElementById("wizPrevBtn")?.addEventListener("click", () => {
    if (!wizState || wizState.step <= 0) return;
    wizState.step -= 1;
    renderCharWizard();
  });

  const advanceStep = () => {
    if (!wizState || wizState.step >= WIZARD_STEPS.length - 1) return;
    wizState.step += 1;
    wizState.visitedSteps.add(wizState.step);
    renderCharWizard();
  };
  document.getElementById("wizNextBtn")?.addEventListener("click", advanceStep);
  document.getElementById("wizSkipBtn")?.addEventListener("click", advanceStep);
  document.getElementById("wizFinishBtn")?.addEventListener("click", commitCharacterFromWizard);

  document.getElementById("wizStepper")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wiz-step]");
    if (!btn || !wizState) return;
    const idx = parseInt(btn.dataset.wizStep, 10);
    if (!Number.isNaN(idx) && idx >= 0 && idx < WIZARD_STEPS.length) {
      wizState.step = idx;
      wizState.visitedSteps.add(idx);
      renderCharWizard();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (choiceModal?.classList.contains("open") && e.key === "Escape") {
      e.preventDefault();
      closeModal("newCharChoiceModal");
      return;
    }
    if (!wizModal.classList.contains("open")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeCharWizard();
    } else if (e.altKey && e.key === "ArrowRight") {
      e.preventDefault();
      advanceStep();
    } else if (e.altKey && e.key === "ArrowLeft" && wizState.step > 0) {
      e.preventDefault();
      wizState.step -= 1;
      renderCharWizard();
    }
  });

  const stage = document.getElementById("wizStage");
  if (!stage) return;

  stage.addEventListener("input", (e) => {
    if (!wizState) return;
    const t = e.target;
    if (t.id === "wizCharName") { wizState.charName = t.value; renderWizardLiveSummary(); }
    else if (t.id === "wizPlayerName") { wizState.playerName = t.value; }
    else if (t.id === "wizLevelRange" || t.id === "wizLevelNum") {
      if (t.value === "") return;
      wizState.level = Math.min(20, Math.max(1, parseInt(t.value, 10) || 1));
      const range = document.getElementById("wizLevelRange");
      const num = document.getElementById("wizLevelNum");
      if (range && range !== t) range.value = wizState.level;
      if (num && num !== t) num.value = wizState.level;
      const hint = stage.querySelector(".wiz-level-picker + .wiz-hint");
      if (hint) hint.textContent = `Proficiency ${formatSigned(getProfBonus(wizState.level))}, Hit Dice ${wizState.level}`;
      const xpOpt = document.querySelector("#wizAdvancement option[value='xp']");
      if (xpOpt) {
        const xpSeed = WIZARD_XP_THRESHOLDS[Math.min(19, Math.max(0, wizState.level - 1))];
        xpOpt.textContent = `XP (${xpSeed.toLocaleString()} XP)`;
      }
      renderWizardLiveSummary();
    } else if (t.id === "wizCustomSubclassInput") { wizState.customSubclass = t.value; renderWizardLiveSummary(); }
    else if (t.classList.contains("wiz-hp-roll-input")) {
      const lvlKey = parseInt(t.dataset.hpLvl, 10);
      const hd = wizGetClassMeta(wizState.charClass).hitDie || 8;
      wizState.rolledHpPerLevel[lvlKey] = Math.min(hd, Math.max(1, parseInt(t.value, 10) || 1));
      renderWizardLiveSummary();
    } else if (t.id === "wizExtraLanguages") { wizState.extraLanguages = t.value; }
    else if (t.id === "wizSpellSearch") {
      wizState.spellSearch = t.value;
      const pos = t.selectionStart;
      renderCharWizard();
      const inp = document.getElementById("wizSpellSearch");
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    } else if (t.id === "wizStartingGoldInput") { wizState.startingGoldGp = Math.max(0, parseInt(t.value, 10) || 0); }
    else if (t.id === "wizPersonalityTraits") { wizState.personalityTraits = t.value; }
    else if (t.id === "wizIdeals") { wizState.ideals = t.value; }
    else if (t.id === "wizBonds") { wizState.bonds = t.value; }
    else if (t.id === "wizFlaws") { wizState.flaws = t.value; }
    else if (t.id === "wizBackstory") { wizState.backstory = t.value; }
    else if (t.classList.contains("wiz-counter-name")) {
      const idx = parseInt(t.dataset.counterIdx, 10);
      if (wizState.extraCounters[idx]) wizState.extraCounters[idx].name = t.value;
    } else if (t.classList.contains("wiz-counter-max")) {
      const idx = parseInt(t.dataset.counterIdx, 10);
      if (wizState.extraCounters[idx]) wizState.extraCounters[idx].max = Math.max(1, parseInt(t.value, 10) || 1);
    }
  });

  stage.addEventListener("change", (e) => {
    if (!wizState) return;
    const t = e.target;
    if (t.id === "wizAdvancement") { wizState.advancement = t.value; }
    else if (t.id === "wizAlignment") { wizState.alignment = t.value; renderWizardLiveSummary(); }
    else if (t.id === "wizAvatarUpload" && t.files && t.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        wizState.avatarDataUrl = reader.result || "";
        wizState.avatarPresetId = "";
        renderCharWizard();
      };
      reader.readAsDataURL(t.files[0]);
    } else if (t.id === "wizRaceSelect") {
      wizState.race = t.value;
      const entry = DND_RACES_CATALOG.find((r) => r.race === wizState.race);
      wizState.subrace = entry?.subraces?.[0] || wizState.race;
      if (wizState.race === "Tortle") wizState.armorId = "tortle";
      renderCharWizard();
    } else if (t.id === "wizSubraceSelect") { wizState.subrace = t.value; renderCharWizard(); }
    else if (t.id === "wizAsiPlus2") {
      wizState.asiPlus2 = t.value;
      if (wizState.asiPlus1A === wizState.asiPlus2) {
        wizState.asiPlus1A = WIZARD_STAT_KEYS.find((k) => k !== wizState.asiPlus2) || "con";
      }
      if (wizState.asiPlus1B === wizState.asiPlus2 || wizState.asiPlus1B === wizState.asiPlus1A) {
        wizState.asiPlus1B = WIZARD_STAT_KEYS.find((k) => k !== wizState.asiPlus2 && k !== wizState.asiPlus1A) || "dex";
      }
      renderCharWizard();
    } else if (t.id === "wizAsiPlus1A") {
      wizState.asiPlus1A = t.value;
      if (wizState.asiPlus1B === wizState.asiPlus1A) {
        wizState.asiPlus1B = WIZARD_STAT_KEYS.find((k) => k !== wizState.asiPlus2 && k !== wizState.asiPlus1A) || "dex";
      }
      renderCharWizard();
    } else if (t.id === "wizAsiPlus1B") { wizState.asiPlus1B = t.value; renderCharWizard(); }
    else if (t.id === "wizClassSelect") { wizSyncClassDefaults(t.value); renderCharWizard(); }
    else if (t.id === "wizSubclassSelect") {
      wizState.subclass = t.value;
      if (wizState.charClass === "Sorcerer" && t.value.toLowerCase().includes("draconic")) {
        wizState.armorId = "draconic";
      }
      renderCharWizard();
    } else if (t.classList.contains("wiz-std-select")) {
      const stat = t.dataset.wizStdStat;
      const newVal = parseInt(t.value, 10);
      const oldVal = wizState.standardAssign[stat];
      const otherStat = WIZARD_STAT_KEYS.find((k) => k !== stat && wizState.standardAssign[k] === newVal);
      if (otherStat) wizState.standardAssign[otherStat] = oldVal;
      wizState.standardAssign[stat] = newVal;
      renderCharWizard();
    } else if (t.classList.contains("wiz-roll-assign-select")) {
      const stat = t.dataset.wizRollStat;
      const newId = t.value || null;
      const oldId = wizState.rolledAssign[stat];
      if (newId) {
        const otherStat = WIZARD_STAT_KEYS.find((k) => k !== stat && wizState.rolledAssign[k] === newId);
        if (otherStat) wizState.rolledAssign[otherStat] = oldId;
      }
      wizState.rolledAssign[stat] = newId;
      renderCharWizard();
    } else if (t.id === "wizBgSelect") { wizState.background = t.value; renderCharWizard(); }
    else if (t.classList.contains("wiz-skill-cb")) {
      const key = t.dataset.wizSkill;
      if (t.checked) {
        if (!wizState.pickedSkills.includes(key)) wizState.pickedSkills.push(key);
      } else {
        wizState.pickedSkills = wizState.pickedSkills.filter((k) => k !== key);
        wizState.pickedExpertise = wizState.pickedExpertise.filter((k) => k !== key);
      }
      renderCharWizard();
    } else if (t.classList.contains("wiz-exp-cb")) {
      const key = t.dataset.wizExp;
      if (t.checked) {
        if (!wizState.pickedExpertise.includes(key)) wizState.pickedExpertise.push(key);
      } else {
        wizState.pickedExpertise = wizState.pickedExpertise.filter((k) => k !== key);
      }
      renderCharWizard();
    } else if (t.id === "wizCasterOverride") { wizState.casterOverride = t.value; renderCharWizard(); }
    else if (t.id === "wizSpellAbilityOverride") { wizState.spellAbilityOverride = t.value; renderCharWizard(); }
    else if (t.id === "wizSpellLvlFilter") { wizState.spellFilterLevel = t.value; renderCharWizard(); }
    else if (t.id === "wizSpellClassOnlyCb") { wizState.spellFilterClassOnly = t.checked; renderCharWizard(); }
    else if (t.classList.contains("wiz-spell-cb")) {
      const spName = t.dataset.wizSpell;
      if (t.checked) {
        if (!wizState.selectedSpells.includes(spName)) wizState.selectedSpells.push(spName);
      } else {
        wizState.selectedSpells = wizState.selectedSpells.filter((s) => s !== spName);
      }
      renderCharWizard();
    } else if (t.id === "wizArmorSelect") { wizState.armorId = t.value; renderCharWizard(); }
    else if (t.id === "wizUseShieldCb") { wizState.useShield = t.checked; renderCharWizard(); }
    else if (t.id === "wizPackSelect") { wizState.packName = t.value; renderCharWizard(); }
    else if (t.classList.contains("wiz-counter-rest")) {
      const idx = parseInt(t.dataset.counterIdx, 10);
      if (wizState.extraCounters[idx]) wizState.extraCounters[idx].restType = t.value;
    }
  });

  stage.addEventListener("click", (e) => {
    if (!wizState) return;
    const presetBtn = e.target.closest("[data-wiz-preset]");
    if (presetBtn) {
      const p = WIZARD_PORTRAIT_PRESETS.find((x) => x.id === presetBtn.dataset.wizPreset);
      if (p) {
        wizState.avatarPresetId = p.id;
        wizState.avatarDataUrl = "data:image/svg+xml;utf8," + encodeURIComponent(p.svg);
        renderCharWizard();
      }
      return;
    }
    if (e.target.closest("#wizClearAvatarBtn")) {
      wizState.avatarDataUrl = "";
      wizState.avatarPresetId = "";
      renderCharWizard();
      return;
    }
    const asiBtn = e.target.closest("[data-wiz-asi-mode]");
    if (asiBtn) { wizState.asiMode = asiBtn.dataset.wizAsiMode; renderCharWizard(); return; }

    const hpMethodBtn = e.target.closest("[data-wiz-hp-method]");
    if (hpMethodBtn) { wizState.hpMethod = hpMethodBtn.dataset.wizHpMethod; renderCharWizard(); return; }

    const rollHpLvlBtn = e.target.closest("[data-roll-hp-lvl]");
    if (rollHpLvlBtn) {
      const l = parseInt(rollHpLvlBtn.dataset.rollHpLvl, 10);
      const hd = wizGetClassMeta(wizState.charClass).hitDie || 8;
      wizState.rolledHpPerLevel[l] = Math.floor(Math.random() * hd) + 1;
      renderCharWizard();
      return;
    }
    if (e.target.closest("#wizRollAllHpBtn")) {
      const hd = wizGetClassMeta(wizState.charClass).hitDie || 8;
      for (let l = 2; l <= wizState.level; l++) {
        wizState.rolledHpPerLevel[l] = Math.floor(Math.random() * hd) + 1;
      }
      renderCharWizard();
      return;
    }

    const abMethodBtn = e.target.closest("[data-wiz-ab-method]");
    if (abMethodBtn) { wizState.abilityMethod = abMethodBtn.dataset.wizAbMethod; renderCharWizard(); return; }

    if (e.target.closest("#wizQuickRecStatsBtn")) {
      const rec = wizGetClassMeta(wizState.charClass).recOrder || WIZARD_STAT_KEYS;
      rec.forEach((stat, idx) => { wizState.standardAssign[stat] = WIZARD_STANDARD_ARRAY[idx]; });
      renderCharWizard();
      return;
    }

    const pbBtn = e.target.closest("[data-wiz-pb-stat]");
    if (pbBtn) {
      const stat = pbBtn.dataset.wizPbStat;
      const delta = parseInt(pbBtn.dataset.delta, 10);
      wizState.pointBuy[stat] = Math.min(15, Math.max(8, (wizState.pointBuy[stat] || 8) + delta));
      renderCharWizard();
      return;
    }

    if (e.target.closest("#wizRoll4d6AllBtn")) { wizRoll4d6DropLowestPool(); renderCharWizard(); return; }

    const rerollBtn = e.target.closest("[data-wiz-reroll-idx]");
    if (rerollBtn) {
      const idx = parseInt(rerollBtn.dataset.wizRerollIdx, 10);
      if (wizState.rolledPool[idx]) {
        const dice = [1, 2, 3, 4].map(() => Math.floor(Math.random() * 6) + 1);
        let minIdx = 0;
        for (let j = 1; j < 4; j++) if (dice[j] < dice[minIdx]) minIdx = j;
        wizState.rolledPool[idx].dice = dice;
        wizState.rolledPool[idx].droppedIdx = minIdx;
        wizState.rolledPool[idx].total = dice.reduce((a, b) => a + b, 0) - dice[minIdx];
        renderCharWizard();
      }
      return;
    }

    if (e.target.closest("#wizAutoPickSpellsBtn")) { wizAutoPickStarterSpells(); renderCharWizard(); return; }

    if (e.target.closest("#wizClearSpellFilterBtn")) {
      wizState.spellSearch = "";
      wizState.spellFilterLevel = "all";
      wizState.spellFilterClassOnly = false;
      renderCharWizard();
      return;
    }

    const equipModeBtn = e.target.closest("[data-wiz-equip-mode]");
    if (equipModeBtn) { wizState.equipMode = equipModeBtn.dataset.wizEquipMode; renderCharWizard(); return; }

    if (e.target.closest("#wizRollGoldBtn")) {
      const meta = wizGetClassMeta(wizState.charClass);
      const m = (meta.goldDice || "4d4").match(/(\d+)d(\d+)/);
      const cnt = m ? parseInt(m[1], 10) : 4;
      const sides = m ? parseInt(m[2], 10) : 4;
      let sum = 0;
      for (let i = 0; i < cnt; i++) sum += Math.floor(Math.random() * sides) + 1;
      wizState.startingGoldGp = sum * (meta.goldMult || 10);
      renderCharWizard();
      return;
    }
    if (e.target.closest("#wizAvgGoldBtn")) {
      wizState.startingGoldGp = wizGetClassMeta(wizState.charClass).goldAvg || 100;
      renderCharWizard();
      return;
    }

    if (e.target.closest("#wizAddCounterBtn")) {
      wizState.extraCounters.push({ name: "", max: 1, restType: "long" });
      renderCharWizard();
      return;
    }
    const delCounterBtn = e.target.closest("[data-del-counter]");
    if (delCounterBtn) {
      const idx = parseInt(delCounterBtn.dataset.delCounter, 10);
      wizState.extraCounters.splice(idx, 1);
      renderCharWizard();
    }
  });
}

loadSheet();
loadAllSpells();
loadAllTraits();
initCharWizard();
initPWAAndNetworkStatus();
initFloatingPartyChatDragAndResize();
initAdminPanel();
initAdminChatSwitcherListeners();
initSessionPresence();
initGlobalSiteNoticeListener();
initOwlbearVTT();

// Check if user opened a 1-click ?room=CODE invite link
const urlParams = new URLSearchParams(window.location.search);
const invitedRoom = urlParams.get("room");
if (invitedRoom && invitedRoom.trim()) {
  const cleanInvite = invitedRoom.trim().toUpperCase();
  window.history.replaceState({}, document.title, window.location.pathname);
  if (activeDMRoomCode && activeDMRoomCode === cleanInvite) {
    startDMLiveListener(activeDMRoomCode);
  } else {
    joinCampaignRoom(cleanInvite);
  }
} else {
  if (activeDMRoomCode) {
    startDMLiveListener(activeDMRoomCode);
  }
  updatePartyStatusUI();
}