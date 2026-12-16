// Complete D&D 5e subclass catalog across all 13 official classes plus Blood Hunter.
// Spell maps are keyed by the class level at which the subclass grants those spells.
const DND_SUBCLASS_CATALOG_2014 = {
  Artificer: {
    Alchemist: {
      spells: { 3: ["Healing Word", "Ray of Sickness"], 5: ["Flaming Sphere", "Melf's Acid Arrow"], 9: ["Gaseous Form", "Mass Healing Word"], 13: ["Blight", "Death Ward"], 17: ["Cloudkill", "Raise Dead"] },
      features: [
        { lvl: 3, name: "Tool Proficiency (Alchemist)", desc: "Gain proficiency with alchemist's supplies." },
        { lvl: 3, name: "Alchemist Spells", desc: "Always have your Alchemist spell list prepared once you reach the listed artificer levels." },
        { lvl: 3, name: "Experimental Elixir", maxUses: 1, restType: "long", desc: "Create a magical elixir after a long rest or by expending a spell slot (Healing, Swiftness, Resilience, Boldness, Flight, or Transformation)." },
        { lvl: 5, name: "Alchemical Savant", desc: "Add your Intelligence modifier (minimum +1) to one healing or acid, fire, necrotic, or poison damage roll when casting with alchemist's supplies." },
        { lvl: 9, name: "Restorative Reagents", desc: "Drinking your experimental elixir grants 2d6 + INT mod temporary HP. Cast Lesser Restoration without a spell slot INT mod times per long rest." },
        { lvl: 15, name: "Chemical Mastery", desc: "Gain resistance to acid and poison damage and immunity to the poisoned condition. Cast Greater Restoration and Heal once per long rest." }
      ]
    },
    Armorer: {
      spells: { 3: ["Magic Missile", "Thunderwave"], 5: ["Mirror Image", "Shatter"], 9: ["Hypnotic Pattern", "Lightning Bolt"], 13: ["Fire Shield", "Greater Invisibility"], 17: ["Passwall", "Wall of Force"] },
      features: [
        { lvl: 3, name: "Tools of the Trade (Armorer)", desc: "Gain proficiency with heavy armor and smith's tools." },
        { lvl: 3, name: "Arcane Armor", desc: "Turn a suit of armor into arcane armor with no Strength requirement; use it as a spellcasting focus and don/doff as an action." },
        { lvl: 3, name: "Armor Model", desc: "Choose Guardian (Thunder Gauntlets, Defensive Field temp HP) or Infiltrator (Lightning Launcher, +5 ft speed, Stealth advantage) after a short or long rest." },
        { lvl: 5, name: "Extra Attack", desc: "Attack twice whenever you take the Attack action on your turn." },
        { lvl: 9, name: "Armor Modifications", desc: "Arcane armor counts as separate pieces for infusions, and your maximum infused items increases by 2 for armor pieces." },
        { lvl: 15, name: "Perfected Armor", desc: "Guardian pulls Huge or smaller creatures 30 ft as a reaction; Infiltrator grants advantage on the next attack against a hit target plus +1d6 lightning damage." }
      ]
    },
    Artillerist: {
      spells: { 3: ["Shield", "Thunderwave"], 5: ["Scorching Ray", "Shatter"], 9: ["Fireball", "Wind Wall"], 13: ["Ice Storm", "Wall of Fire"], 17: ["Cone of Cold", "Wall of Force"] },
      features: [
        { lvl: 3, name: "Tool Proficiency (Artillerist)", desc: "Gain proficiency with woodcarver's tools." },
        { lvl: 3, name: "Eldritch Cannon", maxUses: 1, restType: "long", desc: "Summon a Small or Tiny magical cannon (Flamethrower, Force Ballista, or Protector) activated as a bonus action for 1 hour." },
        { lvl: 5, name: "Arcane Firearm", desc: "Carve sigils into a wand, staff, or rod; add 1d8 to one damage roll of any artificer spell cast through it." },
        { lvl: 9, name: "Explosive Cannon", desc: "Eldritch Cannon damage increases by 1d8, and you can detonate it as an action for 3d8 force damage in a 20-ft radius." },
        { lvl: 15, name: "Fortified Position", desc: "You and allies within 10 ft of your cannon gain half cover (+2 AC and DEX saves), and you can maintain two cannons at once." }
      ]
    },
    "Battle Smith": {
      spells: { 3: ["Heroism", "Shield"], 5: ["Branding Smite", "Warding Bond"], 9: ["Aura of Vitality", "Conjure Barrage"], 13: ["Aura of Purity", "Fire Shield"], 17: ["Banishing Smite", "Mass Cure Wounds"] },
      features: [
        { lvl: 3, name: "Tool Proficiency (Battle Smith)", desc: "Gain proficiency with smith's tools." },
        { lvl: 3, name: "Battle Ready", desc: "Gain proficiency with martial weapons and use Intelligence for attack and damage rolls with magic weapons." },
        { lvl: 3, name: "Steel Defender", desc: "Command a loyal construct companion using your bonus action; it protects nearby allies with Deflect Attack." },
        { lvl: 5, name: "Extra Attack", desc: "Attack twice whenever you take the Attack action on your turn." },
        { lvl: 9, name: "Arcane Jolt", desc: "When you or your Steel Defender hits a target, deal +2d6 force damage or heal an ally within 30 ft for 2d6 HP (INT mod uses per long rest)." },
        { lvl: 15, name: "Improved Defender", desc: "Arcane Jolt increases to 4d6, Steel Defender gains +2 AC, and Deflect Attack deals 1d4 + INT mod force damage to the attacker." }
      ]
    }
  },

  Barbarian: {
    "Path of the Ancestral Guardian": {
      features: [
        { lvl: 3, name: "Ancestral Protectors", desc: "While raging, the first creature you hit on your turn has disadvantage on attacks against others, and others have resistance to its damage." },
        { lvl: 6, name: "Spirit Shield", desc: "Reaction while raging: reduce damage taken by an ally within 30 ft by 2d6 (3d6 at 10th, 4d6 at 14th)." },
        { lvl: 10, name: "Consult the Spirits", maxUses: 1, restType: "short", desc: "Cast Augury or Clairvoyance without slots or components once per short or long rest." },
        { lvl: 14, name: "Vengeful Ancestors", desc: "When Spirit Shield reduces damage, the attacker takes force damage equal to the amount prevented." }
      ]
    },
    "Path of the Battlerager": {
      features: [
        { lvl: 3, name: "Battlerager Armor", desc: "While raging in spiked armor, make a bonus action melee attack with armor spikes (1d4 + STR piercing) and deal 3 piercing damage on a successful grapple." },
        { lvl: 6, name: "Reckless Abandon", desc: "When you use Reckless Attack while raging, gain temporary HP equal to your CON modifier." },
        { lvl: 10, name: "Battlerager Charge", desc: "Take the Dash action as a bonus action while raging." },
        { lvl: 14, name: "Spiked Retribution", desc: "While raging in spiked armor, attackers within 5 ft who hit you take 3 piercing damage." }
      ]
    },
    "Path of the Beast": {
      features: [
        { lvl: 3, name: "Form of the Beast", desc: "When you rage, manifest a Bite (1d8 piercing, heal PB HP once/turn if below half HP), Claws (1d6 slashing, extra claw attack), or Tail (1d8 piercing, reach, reaction +1d8 AC)." },
        { lvl: 6, name: "Bestial Soul", desc: "Natural weapons count as magical; choose swimming/water breathing, climbing on ceilings, or adding Athletics to jump distance after a rest." },
        { lvl: 10, name: "Infectious Fury", desc: "When you hit a creature with a natural weapon while raging, force a WIS save or make it attack an ally or take 2d12 psychic damage (PB uses/LR)." },
        { lvl: 14, name: "Call the Hunt", desc: "When you rage, empower willing creatures within 30 ft (+1d6 damage once/turn) and gain 5 temp HP per creature (PB uses/LR)." }
      ]
    },
    "Path of the Berserker": {
      features: [
        { lvl: 3, name: "Frenzy", desc: "While raging, make a single melee weapon attack as a bonus action each turn; gain one level of exhaustion when rage ends." },
        { lvl: 6, name: "Mindless Rage", desc: "You cannot be charmed or frightened while raging." },
        { lvl: 10, name: "Intimidating Presence", desc: "Action: frighten a creature within 30 ft on a failed WIS save until the end of your next turn." },
        { lvl: 14, name: "Retaliation", desc: "Reaction: make a melee weapon attack against a creature within 5 ft that damages you." }
      ]
    },
    "Path of the Giant": {
      features: [
        { lvl: 3, name: "Giant's Power", desc: "Learn Giant (or another language) and either Druidcraft or Thaumaturgy." },
        { lvl: 3, name: "Giant's Havoc", desc: "Add Rage Damage to thrown STR attacks. While raging, become Large (Huge at 14th) and gain +5 ft reach (+10 ft at 14th)." },
        { lvl: 6, name: "Elemental Cleaver", desc: "While raging, infuse one weapon with acid, cold, fire, thunder, or lightning (+1d6 damage, thrown 20/60, returns after throw)." },
        { lvl: 10, name: "Mighty Impel", desc: "Bonus action while raging: hurl a Medium or smaller creature within reach up to 30 ft." },
        { lvl: 14, name: "Demiurgic Colossus", desc: "Grow to Huge size with +10 ft reach, Elemental Cleaver deals +2d6, and Mighty Impel works on Large creatures." }
      ]
    },
    "Path of the Storm Herald": {
      features: [
        { lvl: 3, name: "Storm Aura", desc: "While raging, project a 10-ft Desert (fire damage), Sea (lightning bolt save), or Tundra (ally temp HP) aura triggered as a bonus action." },
        { lvl: 6, name: "Storm Soul", desc: "Gain elemental resistance and utility matching your chosen Desert, Sea, or Tundra environment." },
        { lvl: 10, name: "Shielding Storm", desc: "Creatures of your choice in your Storm Aura gain your Storm Soul damage resistance." },
        { lvl: 14, name: "Raging Storm", desc: "Upgrade your aura: Desert reaction fire damage, Sea prone on failed STR save, or Tundra speed reduced to 0 on failed STR save." }
      ]
    },
    "Path of the Totem Warrior": {
      features: [
        { lvl: 3, name: "Spirit Seeker", desc: "Cast Beast Sense and Speak with Animals as rituals." },
        { lvl: 3, name: "Totem Spirit", desc: "Choose a spirit animal while raging: Bear (resistance to all damage except psychic), Eagle (bonus Dash, disadv on OAs), Wolf (allies get adv on melee vs adjacent foes), Elk, or Tiger." },
        { lvl: 6, name: "Aspect of the Beast", desc: "Gain a passive utility blessing from your chosen totem spirit." },
        { lvl: 10, name: "Spirit Walker", desc: "Cast Commune with Nature as a ritual." },
        { lvl: 14, name: "Totemic Attunement", desc: "Gain a capstone combat power while raging based on your totem animal." }
      ]
    },
    "Path of Wild Magic": {
      features: [
        { lvl: 3, name: "Magic Awareness", desc: "Action: sense spells and magic items within 60 ft until your next turn (PB uses per long rest)." },
        { lvl: 3, name: "Wild Surge", desc: "Roll on the Wild Magic table each time you enter rage for an unpredictable arcane effect." },
        { lvl: 6, name: "Bolstering Magic", desc: "Action: touch a creature to grant +1d3 to attacks/checks for 10 min or restore a spell slot of 1d3 level (PB uses/LR)." },
        { lvl: 10, name: "Unstable Backlash", desc: "Reaction when damaged or failing a save while raging: roll a new Wild Surge effect immediately." },
        { lvl: 14, name: "Controlled Surge", desc: "Roll twice on the Wild Magic table and choose which effect occurs." }
      ]
    },
    "Path of the Zealot": {
      features: [
        { lvl: 3, name: "Divine Fury", desc: "While raging, the first creature you hit on your turn takes an extra 1d6 + half your barbarian level radiant or necrotic damage." },
        { lvl: 3, name: "Warrior of the Gods", desc: "Spells whose sole effect is returning you to life require no material components." },
        { lvl: 6, name: "Fanatical Focus", maxUses: 1, restType: "short", desc: "Reroll a failed saving throw once per rage." },
        { lvl: 10, name: "Zealous Presence", maxUses: 1, restType: "long", desc: "Bonus action: up to 10 allies within 60 ft gain advantage on attacks and saving throws until your next turn (1/LR)." },
        { lvl: 14, name: "Rage Beyond Death", desc: "While raging, having 0 HP does not knock you unconscious; you only die if still at 0 HP when rage ends." }
      ]
    }
  },

  Bard: {
    "College of Creation": {
      features: [
        { lvl: 3, name: "Mote of Potential", desc: "Bardic Inspiration creates a mote granting bonus effects on ability checks (roll twice), attacks (thunder splash), or saves (temp HP)." },
        { lvl: 3, name: "Performance of Creation", maxUses: 1, restType: "long", desc: "Action: conjure one nonmagical item worth up to 20 x bard level gp for PB hours." },
        { lvl: 6, name: "Animating Performance", maxUses: 1, restType: "long", desc: "Action: animate a Large or smaller nonmagical item within 30 ft for 1 hour, commanded via bonus action." },
        { lvl: 14, name: "Creative Crescendo", desc: "Create up to CHA mod items at once with no gp limit, and one may be Huge." }
      ]
    },
    "College of Eloquence": {
      features: [
        { lvl: 3, name: "Silver Tongue", desc: "Treat any d20 roll of 9 or lower as a 10 on Charisma (Persuasion) and (Deception) checks." },
        { lvl: 3, name: "Unsettling Words", desc: "Bonus action: expend Bardic Inspiration to subtract the roll from one creature's next saving throw within 60 ft." },
        { lvl: 6, name: "Unfailing Inspiration", desc: "If a creature rolls your Bardic Inspiration die and still fails, it keeps the die." },
        { lvl: 6, name: "Universal Speech", maxUses: 1, restType: "long", desc: "Action: up to CHA mod creatures within 60 ft understand any language you speak for 1 hour." },
        { lvl: 14, name: "Infectious Inspiration", desc: "Reaction when an ally succeeds using your Bardic Inspiration: grant another ally within 60 ft a free Inspiration die (CHA mod/LR)." }
      ]
    },
    "College of Glamour": {
      features: [
        { lvl: 3, name: "Mantle of Inspiration", desc: "Bonus action: expend Bardic Inspiration to grant up to CHA mod allies temp HP (5/8/11/14) and a reaction move without OAs." },
        { lvl: 3, name: "Enthralling Performance", maxUses: 1, restType: "short", desc: "Perform for 1 minute to charm up to CHA mod humanoids within 60 ft for 1 hour." },
        { lvl: 6, name: "Mantle of Majesty", maxUses: 1, restType: "long", desc: "Bonus action: for 1 minute (concentration), cast Command as a bonus action each turn; charmed targets fail automatically." },
        { lvl: 14, name: "Unbreakable Majesty", maxUses: 1, restType: "short", desc: "Bonus action: for 1 minute, attackers must pass a CHA save to target you or choose another target." }
      ]
    },
    "College of Lore": {
      features: [
        { lvl: 3, name: "Bonus Proficiencies (Lore)", desc: "Gain proficiency with three skills of your choice." },
        { lvl: 3, name: "Cutting Words", desc: "Reaction: expend Bardic Inspiration to subtract the roll from a creature's attack roll, ability check, or damage roll within 60 ft." },
        { lvl: 6, name: "Additional Magical Secrets", desc: "Learn two spells of your choice from any class." },
        { lvl: 14, name: "Peerless Skill", desc: "Add a Bardic Inspiration die to your own ability check." }
      ]
    },
    "College of Spirits": {
      features: [
        { lvl: 3, name: "Guiding Whispers", desc: "Learn the Guidance cantrip with a 60-ft range." },
        { lvl: 3, name: "Spiritual Focus", desc: "Use a candle, crystal ball, skull, spirit board, or tarokka deck as a focus; at 6th level add 1d6 to one damage or healing roll." },
        { lvl: 3, name: "Tales from Beyond", desc: "Bonus action: expend Bardic Inspiration to roll a Spirit Tale and unleash its effect as an action." },
        { lvl: 6, name: "Spirit Session", maxUses: 1, restType: "long", desc: "Conduct a 1-hour seance to learn one divination or necromancy spell from any class until your next long rest." },
        { lvl: 14, name: "Mystical Connection", desc: "Roll twice on the Spirit Tales table and choose which effect to store." }
      ]
    },
    "College of Swords": {
      features: [
        { lvl: 3, name: "Bonus Proficiencies (College of Swords)", desc: "Gain proficiency with medium armor and the scimitar, and you can use a simple or martial melee weapon you are proficient with as a spellcasting focus for your Bard spells." },
        { lvl: 3, name: "Fighting Style (College of Swords)", desc: "Adopt Dueling (+2 damage when wielding one melee weapon in one hand) or Two-Weapon Fighting (add ability modifier to off-hand damage roll)." },
        { lvl: 3, name: "Blade Flourish", desc: "When taking the Attack action, gain +10 ft speed and expend Bardic Inspiration on a hit for Defensive, Slashing, or Mobile Flourish." },
        { lvl: 6, name: "Extra Attack", desc: "Attack twice whenever you take the Attack action on your turn." },
        { lvl: 14, name: "Master's Flourish", desc: "Roll a d6 for Blade Flourish instead of expending a Bardic Inspiration die." }
      ]
    },
    "College of Valor": {
      features: [
        { lvl: 3, name: "Bonus Proficiencies (Valor)", desc: "Gain proficiency with medium armor, shields, and martial weapons." },
        { lvl: 3, name: "Combat Inspiration", desc: "Allies can add your Bardic Inspiration die to weapon damage rolls or as a reaction to AC against one attack." },
        { lvl: 6, name: "Extra Attack", desc: "Attack twice whenever you take the Attack action on your turn." },
        { lvl: 14, name: "Battle Magic", desc: "When you use your action to cast a bard spell, make one weapon attack as a bonus action." }
      ]
    },
    "College of Whispers": {
      features: [
        { lvl: 3, name: "Psychic Blades", desc: "Once per turn on a weapon hit, expend Bardic Inspiration to deal extra psychic damage (2d6, 3d6 at 5th, 5d6 at 10th, 8d6 at 15th)." },
        { lvl: 3, name: "Words of Terror", maxUses: 1, restType: "short", desc: "Speak privately with a humanoid for 1 minute to frighten it of a creature for 1 hour on a failed WIS save." },
        { lvl: 6, name: "Mantle of Whispers", maxUses: 1, restType: "short", desc: "Reaction when a humanoid dies within 30 ft: capture its shadow to assume its appearance and surface memories for 1 hour." },
        { lvl: 14, name: "Shadow Lore", maxUses: 1, restType: "long", desc: "Action: whisper to a creature within 30 ft; on a failed WIS save it is charmed and obeys you for 8 hours." }
      ]
    }
  },

  Cleric: {
    "Arcana Domain": {
      spells: { 1: ["Detect Magic", "Magic Missile"], 3: ["Magic Weapon", "Nystul's Magic Aura"], 5: ["Dispel Magic", "Magic Circle"], 7: ["Arcane Eye", "Leomund's Secret Chest"], 9: ["Planar Binding", "Teleportation Circle"] },
      features: [
        { lvl: 1, name: "Arcane Initiate", desc: "Gain Arcana proficiency and two wizard cantrips that count as cleric cantrips." },
        { lvl: 2, name: "Channel Divinity: Arcane Abjuration", desc: "Action: force one celestial, elemental, fey, or fiend within 30 ft to make a WIS save or be turned (banished at higher levels)." },
        { lvl: 6, name: "Spell Breaker", desc: "When you restore HP to an ally with a 1st-level or higher spell, also end one spell on them of equal or lower level." },
        { lvl: 8, name: "Potent Spellcasting", desc: "Add your Wisdom modifier to the damage dealt with any cleric cantrip." },
        { lvl: 17, name: "Arcane Mastery", desc: "Add one 6th-, 7th-, 8th-, and 9th-level wizard spell to your domain spells." }
      ]
    },
    "Death Domain": {
      spells: { 1: ["False Life", "Ray of Sickness"], 3: ["Blindness/Deafness", "Ray of Enfeeblement"], 5: ["Animate Dead", "Vampiric Touch"], 7: ["Blight", "Death Ward"], 9: ["Antilife Shell", "Cloudkill"] },
      features: [
        { lvl: 1, name: "Bonus Proficiency (Death Domain)", desc: "Gain proficiency with martial weapons." },
        { lvl: 1, name: "Reaper", desc: "Learn one necromancy cantrip from any spell list. When you cast a necromancy cantrip that normally targets one creature, it can instead target two creatures within 5 feet of each other." },
        { lvl: 2, name: "Channel Divinity: Touch of Death", desc: "When you hit with a melee attack, deal extra necrotic damage equal to 5 + twice your cleric level." },
        { lvl: 6, name: "Inescapable Destruction", desc: "Necrotic damage dealt by your cleric spells and Channel Divinity ignores resistance to necrotic damage." },
        { lvl: 8, name: "Divine Strike (Necrotic)", desc: "Once per turn on a weapon hit, deal +1d8 necrotic damage (+2d8 at 14th level)." },
        { lvl: 17, name: "Improved Reaper", desc: "1st- to 5th-level necromancy spells that target one creature can target two creatures within 5 ft of each other." }
      ]
    },
    "Forge Domain": {
      spells: { 1: ["Identify", "Searing Smite"], 3: ["Heat Metal", "Magic Weapon"], 5: ["Elemental Weapon", "Protection from Energy"], 7: ["Fabricate", "Wall of Fire"], 9: ["Animate Objects", "Creation"] },
      features: [
        { lvl: 1, name: "Bonus Proficiencies (Forge Domain)", desc: "Gain proficiency with heavy armor and smith's tools." },
        { lvl: 1, name: "Blessing of the Forge", maxUses: 1, restType: "long", desc: "At the end of a long rest, touch one nonmagical object (suit of armor or simple/martial weapon) to make it a +1 magic item until your next long rest (1/Long Rest)." },
        { lvl: 2, name: "Channel Divinity: Artisan's Blessing", desc: "1-hour ritual: forge a nonmagical metal item worth up to 100 gp from metal of equal value." },
        { lvl: 6, name: "Soul of the Forge", desc: "Gain fire resistance and +1 AC while wearing heavy armor." },
        { lvl: 8, name: "Divine Strike (Fire)", desc: "Once per turn on a weapon hit, deal +1d8 fire damage (+2d8 at 14th level)." },
        { lvl: 17, name: "Saint of Forge and Fire", desc: "Gain immunity to fire damage and resistance to nonmagical bludgeoning, piercing, and slashing damage in heavy armor." }
      ]
    },
    "Grave Domain": {
      spells: { 1: ["Bane", "False Life"], 3: ["Gentle Repose", "Ray of Enfeeblement"], 5: ["Revivify", "Vampiric Touch"], 7: ["Blight", "Death Ward"], 9: ["Antilife Shell", "Raise Dead"] },
      features: [
        { lvl: 1, name: "Circle of Mortality", desc: "Maximize healing dice on creatures at 0 HP; learn Spare the Dying as a bonus action with 30-ft range." },
        { lvl: 1, name: "Eyes of the Grave", desc: "Action: detect undead within 60 ft (WIS mod uses per long rest)." },
        { lvl: 2, name: "Channel Divinity: Path to the Grave", desc: "Action: curse a creature within 30 ft so the next attack that hits it deals vulnerable (double) damage." },
        { lvl: 6, name: "Sentinel at Death's Door", desc: "Reaction: turn a critical hit against yourself or an ally within 30 ft into a normal hit (WIS mod/LR)." },
        { lvl: 8, name: "Potent Spellcasting", desc: "Add your Wisdom modifier to cleric cantrip damage." },
        { lvl: 17, name: "Keeper of Souls", desc: "Reaction when an enemy dies within 60 ft: restore HP equal to its number of Hit Dice to yourself or an ally." }
      ]
    },
    "Knowledge Domain": {
      spells: { 1: ["Command", "Identify"], 3: ["Augury", "Suggestion"], 5: ["Nondetection", "Speak with Dead"], 7: ["Arcane Eye", "Confusion"], 9: ["Legend Lore", "Scrying"] },
      features: [
        { lvl: 1, name: "Blessings of Knowledge", desc: "Learn two languages and gain proficiency with doubled PB in two of Arcana, History, Nature, or Religion." },
        { lvl: 2, name: "Channel Divinity: Knowledge of the Ages", desc: "Action: gain proficiency in any skill or tool for 10 minutes." },
        { lvl: 6, name: "Channel Divinity: Read Thoughts", desc: "Action: read a creature's surface thoughts for 1 minute and cast Suggestion on it without a slot." },
        { lvl: 8, name: "Potent Spellcasting", desc: "Add your Wisdom modifier to cleric cantrip damage." },
        { lvl: 17, name: "Visions of the Past", maxUses: 1, restType: "short", desc: "Meditate to view recent events surrounding an object or area." }
      ]
    },
    "Life Domain": {
      spells: { 1: ["Bless", "Cure Wounds"], 3: ["Lesser Restoration", "Spiritual Weapon"], 5: ["Beacon of Hope", "Revivify"], 7: ["Death Ward", "Guardian of Faith"], 9: ["Mass Cure Wounds", "Raise Dead"] },
      features: [
        { lvl: 1, name: "Bonus Proficiency (Life Domain)", desc: "Gain proficiency with heavy armor." },
        { lvl: 1, name: "Disciple of Life", desc: "Whenever you use a spell of 1st level or higher to restore hit points to a creature, the creature regains additional hit points equal to 2 + the spell's level." },
        { lvl: 2, name: "Channel Divinity: Preserve Life", desc: "Action: restore 5 x cleric level HP divided among creatures within 30 ft (up to half their max HP)." },
        { lvl: 6, name: "Blessed Healer", desc: "When you cast a healing spell on another creature, you also regain 2 + spell level HP." },
        { lvl: 8, name: "Divine Strike (Radiant)", desc: "Once per turn on a weapon hit, deal +1d8 radiant damage (+2d8 at 14th level)." },
        { lvl: 17, name: "Supreme Healing", desc: "Use the maximum possible value for every die rolled to restore HP with a spell." }
      ]
    },
    "Light Domain": {
      spells: { 1: ["Burning Hands", "Faerie Fire"], 3: ["Flaming Sphere", "Scorching Ray"], 5: ["Daylight", "Fireball"], 7: ["Guardian of Faith", "Wall of Fire"], 9: ["Flame Strike", "Scrying"] },
      features: [
        { lvl: 1, name: "Bonus Cantrip (Light Domain)", desc: "Learn the Light cantrip if you don't already know it." },
        { lvl: 1, name: "Warding Flare", maxUses: 1, usesFormula: "wis", restType: "long", desc: "Reaction: when a creature you can see within 30 ft attacks you (must not be immune to Blinded), flash light to impose disadvantage on its attack roll before knowing hit/miss. Uses equal WIS mod (min 1) per Long Rest." },
        { lvl: 2, name: "Channel Divinity: Radiance of the Dawn", desc: "Action: dispel magical darkness and deal 2d10 + cleric level radiant damage in a 30-ft radius (CON save half)." },
        { lvl: 6, name: "Improved Flare", desc: "Use Warding Flare to protect an ally within 30 ft." },
        { lvl: 8, name: "Potent Spellcasting", desc: "Add your Wisdom modifier to cleric cantrip damage." },
        { lvl: 17, name: "Corona of Light", desc: "Action: emit bright sunlight for 1 minute; enemies in bright light have disadvantage on saves against fire and radiant spells." }
      ]
    },
    "Nature Domain": {
      spells: { 1: ["Animal Friendship", "Speak with Animals"], 3: ["Barkskin", "Spike Growth"], 5: ["Plant Growth", "Wind Wall"], 7: ["Dominate Beast", "Grasping Vine"], 9: ["Insect Plague", "Tree Stride"] },
      features: [
        { lvl: 1, name: "Acolyte of Nature", desc: "Learn one druid cantrip of your choice and gain proficiency in one of Animal Handling, Nature, or Survival." },
        { lvl: 1, name: "Bonus Proficiency (Nature Domain)", desc: "Gain proficiency with heavy armor." },
        { lvl: 2, name: "Channel Divinity: Charm Animals and Plants", desc: "Action: charm beasts and plants within 30 ft for 1 minute on a failed WIS save." },
        { lvl: 6, name: "Dampen Elements", desc: "Reaction: grant yourself or an ally within 30 ft resistance to acid, cold, fire, lightning, or thunder damage." },
        { lvl: 8, name: "Divine Strike (Elemental)", desc: "Once per turn on a weapon hit, deal +1d8 cold, fire, or lightning damage (+2d8 at 14th level)." },
        { lvl: 17, name: "Master of Nature", desc: "Use a bonus action to issue verbal commands to creatures charmed by your Channel Divinity." }
      ]
    },
    "Order Domain": {
      spells: { 1: ["Command", "Heroism"], 3: ["Hold Person", "Zone of Truth"], 5: ["Mass Healing Word", "Slow"], 7: ["Compulsion", "Locate Creature"], 9: ["Commune", "Dominate Person"] },
      features: [
        { lvl: 1, name: "Bonus Proficiencies (Order Domain)", desc: "Gain proficiency with heavy armor and in either Intimidation or Persuasion." },
        { lvl: 1, name: "Voice of Authority", desc: "If you cast a 1st-level or higher spell targeting an ally, that ally can immediately use its reaction to make one weapon attack against a creature of your choice that you can see (1 ally per casting)." },
        { lvl: 2, name: "Channel Divinity: Order's Demand", desc: "Action: charm creatures within 30 ft on a failed WIS save and compel them to drop what they are holding." },
        { lvl: 6, name: "Embodiment of the Law", desc: "Cast enchantment spells with a casting time of 1 action as a bonus action (WIS mod/LR)." },
        { lvl: 8, name: "Divine Strike (Psychic)", desc: "Once per turn on a weapon hit, deal +1d8 psychic damage (+2d8 at 14th level)." },
        { lvl: 17, name: "Order's Wrath", desc: "Creatures hit by your Divine Strike are cursed so the next ally hit deals +2d8 psychic damage." }
      ]
    },
    "Peace Domain": {
      spells: { 1: ["Heroism", "Sanctuary"], 3: ["Aid", "Warding Bond"], 5: ["Beacon of Hope", "Sending"], 7: ["Aura of Purity", "Otiluke's Resilient Sphere"], 9: ["Greater Restoration", "Rary's Telepathic Bond"] },
      features: [
        { lvl: 1, name: "Implement of Peace", desc: "Gain proficiency in Insight, Performance, or Persuasion." },
        { lvl: 1, name: "Emboldening Bond", maxUses: 2, usesFormula: "pb", restType: "long", desc: "Action: bond up to PB willing creatures within 30 ft for 10 minutes. Once per turn while within 30 ft of another bonded creature, a bonded creature can roll 1d4 and add it to an attack roll, ability check, or saving throw. PB uses per Long Rest." },
        { lvl: 2, name: "Channel Divinity: Balm of Peace", desc: "Action: move up to your speed without OAs and heal each creature you pass within 5 ft for 2d6 + WIS mod HP." },
        { lvl: 6, name: "Protective Bond", desc: "Reaction: a bonded ally can teleport up to 30 ft to take damage intended for another bonded ally." },
        { lvl: 8, name: "Potent Spellcasting", desc: "Add your Wisdom modifier to cleric cantrip damage." },
        { lvl: 17, name: "Expansive Bond", desc: "Bond range expands to 60 ft, and Protective Bond grants resistance to the intercepted damage." }
      ]
    },
    "Tempest Domain": {
      spells: { 1: ["Fog Cloud", "Thunderwave"], 3: ["Gust of Wind", "Shatter"], 5: ["Call Lightning", "Sleet Storm"], 7: ["Control Water", "Ice Storm"], 9: ["Destructive Wave", "Insect Plague"] },
      features: [
        { lvl: 1, name: "Bonus Proficiencies (Tempest Domain)", desc: "Gain proficiency with martial weapons and heavy armor." },
        { lvl: 1, name: "Wrath of the Storm", maxUses: 1, usesFormula: "wis", restType: "long", desc: "Reaction: when a creature within 5 ft hits you with an attack, force a DEX save dealing 2d8 lightning or thunder damage (half on success). Uses equal WIS mod (min 1) per Long Rest." },
        { lvl: 2, name: "Channel Divinity: Destructive Wrath", desc: "Deal maximum damage instead of rolling when dealing lightning or thunder damage." },
        { lvl: 6, name: "Thunderbolt Strike", desc: "When you deal lightning damage to a Large or smaller creature, push it up to 10 ft away." },
        { lvl: 8, name: "Divine Strike (Thunder)", desc: "Once per turn on a weapon hit, deal +1d8 thunder damage (+2d8 at 14th level)." },
        { lvl: 17, name: "Stormborn", desc: "Gain a flying speed equal to your walking speed whenever you are outdoors." }
      ]
    },
    "Trickery Domain": {
      spells: { 1: ["Charm Person", "Disguise Self"], 3: ["Mirror Image", "Pass without Trace"], 5: ["Blink", "Dispel Magic"], 7: ["Dimension Door", "Polymorph"], 9: ["Dominate Person", "Modify Memory"] },
      features: [
        { lvl: 1, name: "Blessing of the Trickster", desc: "Action: touch another creature to grant it advantage on Stealth checks for 1 hour." },
        { lvl: 2, name: "Channel Divinity: Invoke Duplicity", desc: "Action: create a 1-minute illusory duplicate; cast spells from its space and gain advantage on attacks when both are within 5 ft of a target." },
        { lvl: 6, name: "Channel Divinity: Cloak of Shadows", desc: "Action: become invisible until the end of your next turn." },
        { lvl: 8, name: "Divine Strike (Poison)", desc: "Once per turn on a weapon hit, deal +1d8 poison damage (+2d8 at 14th level)." },
        { lvl: 17, name: "Improved Duplicity", desc: "Create up to four duplicates with Invoke Duplicity and move any number of them with one bonus action." }
      ]
    },
    "Twilight Domain": {
      spells: { 1: ["Faerie Fire", "Sleep"], 3: ["Moonbeam", "See Invisibility"], 5: ["Aura of Vitality", "Leomund's Tiny Hut"], 7: ["Aura of Life", "Greater Invisibility"], 9: ["Circle of Power", "Mislead"] },
      features: [
        { lvl: 1, name: "Bonus Proficiencies (Twilight Domain)", desc: "Gain proficiency with martial weapons and heavy armor." },
        { lvl: 1, name: "Eyes of Night", maxUses: 1, restType: "long", desc: "Gain 300-ft Darkvision. As an action, share this 300-ft Darkvision with up to WIS mod willing creatures within 10 ft for 1 hour (1/Long Rest or expend any spell slot)." },
        { lvl: 1, name: "Vigilant Blessing", desc: "Action: touch a creature to grant it advantage on its next initiative roll." },
        { lvl: 2, name: "Channel Divinity: Twilight Sanctuary", desc: "Action: 30-ft dim-light sphere for 1 minute; grant allies ending their turn inside 1d6 + cleric level temp HP or end charmed/frightened." },
        { lvl: 6, name: "Steps of Night", desc: "Bonus action in dim light or darkness: gain a flying speed equal to your walking speed for 1 minute (PB/LR)." },
        { lvl: 8, name: "Divine Strike (Radiant)", desc: "Once per turn on a weapon hit, deal +1d8 radiant damage (+2d8 at 14th level)." },
        { lvl: 17, name: "Twilight Shroud", desc: "You and allies inside Twilight Sanctuary gain half cover (+2 AC and DEX saves)." }
      ]
    },
    "War Domain": {
      spells: { 1: ["Divine Favor", "Shield of Faith"], 3: ["Magic Weapon", "Spiritual Weapon"], 5: ["Crusader's Mantle", "Spirit Guardians"], 7: ["Freedom of Movement", "Stoneskin"], 9: ["Flame Strike", "Hold Monster"] },
      features: [
        { lvl: 1, name: "Bonus Proficiencies (War Domain)", desc: "Gain proficiency with martial weapons and heavy armor." },
        { lvl: 1, name: "War Priest", maxUses: 1, usesFormula: "wis", restType: "long", desc: "When you use the Attack action, make one weapon attack as a Bonus Action. Uses equal WIS mod (min 1) per Long Rest." },
        { lvl: 2, name: "Channel Divinity: Guided Strike", desc: "Grant yourself a +10 bonus to an attack roll after seeing the die." },
        { lvl: 6, name: "Channel Divinity: War God's Blessing", desc: "Reaction: grant an ally within 30 ft a +10 bonus to an attack roll." },
        { lvl: 8, name: "Divine Strike (Weapon)", desc: "Once per turn on a weapon hit, deal +1d8 weapon damage (+2d8 at 14th level)." },
        { lvl: 17, name: "Avatar of Battle", desc: "Gain resistance to nonmagical bludgeoning, piercing, and slashing damage." }
      ]
    }
  },

  Druid: {
    "Circle of Dreams": {
      features: [
        { lvl: 2, name: "Balm of the Summer Court", desc: "Pool of d6s equal to druid level; bonus action to heal an ally within 120 ft and grant 1 temp HP per die spent." },
        { lvl: 6, name: "Hearth of Moonlight and Shadow", desc: "During a rest, create a 30-ft invisible sphere granting +5 to Stealth and Perception checks." },
        { lvl: 10, name: "Hidden Paths", desc: "Bonus action: teleport 60 ft, or action to teleport a willing ally 30 ft (WIS mod/LR)." },
        { lvl: 14, name: "Walker in Dreams", maxUses: 1, restType: "long", desc: "After a short rest, cast Dream, Scrying, or Teleportation Circle (to your last long rest site) once per long rest." }
      ]
    },
    "Circle of the Land": {
      spells: { 3: ["Misty Step", "Pass without Trace"], 5: ["Call Lightning", "Haste"], 7: ["Freedom of Movement", "Polymorph"], 9: ["Commune with Nature", "Tree Stride"] },
      features: [
        { lvl: 2, name: "Bonus Cantrip (Circle of the Land)", desc: "Learn one additional druid cantrip of your choice." },
        { lvl: 2, name: "Natural Recovery", maxUses: 1, restType: "long", desc: "During a short rest, recover expended spell slots with a combined level equal to or less than half your druid level (rounded up), max 5th level (1/Long Rest)." },
        { lvl: 3, name: "Circle Spells (Land)", desc: "Always have your chosen terrain's Circle Spells prepared (Arctic, Coast, Desert, Forest, Grassland, Mountain, Swamp, or Underdark)." },
        { lvl: 6, name: "Land's Stride", desc: "Move through nonmagical difficult terrain and plants without extra cost; advantage on saves vs magical impeding plants." },
        { lvl: 10, name: "Nature's Ward", desc: "Immune to poison and disease, and cannot be charmed or frightened by elementals or fey." },
        { lvl: 14, name: "Nature's Sanctuary", desc: "Beasts and plants must pass a WIS save to attack you." }
      ]
    },
    "Circle of the Moon": {
      features: [
        { lvl: 2, name: "Combat Wild Shape", desc: "Use Wild Shape as a bonus action; expend spell slots as a bonus action while transformed to regain 1d8 HP per slot level." },
        { lvl: 2, name: "Circle Forms", desc: "Transform into beasts up to CR 1 (starting at 6th level, CR equal to druid level / 3 rounded down)." },
        { lvl: 6, name: "Primal Strike", desc: "Your attacks in beast form count as magical for overcoming resistances." },
        { lvl: 10, name: "Elemental Wild Shape", desc: "Expend two uses of Wild Shape to transform into an air, earth, fire, or water elemental." },
        { lvl: 14, name: "Thousand Forms", desc: "Cast Alter Self at will." }
      ]
    },
    "Circle of the Shepherd": {
      features: [
        { lvl: 2, name: "Speech of the Woods", desc: "Learn Sylvan and communicate simple ideas with beasts." },
        { lvl: 2, name: "Spirit Totem", maxUses: 1, restType: "short", desc: "Bonus action: summon a 30-ft Bear (temp HP + STR adv), Hawk (reaction attack adv + Perc adv), or Unicorn (healing aura) spirit for 1 minute." },
        { lvl: 6, name: "Mighty Summoner", desc: "Beasts and fey you summon gain +2 HP per Hit Die and magical natural weapons." },
        { lvl: 10, name: "Guardian Spirit", desc: "Beasts and fey you summon regain half your druid level HP at the end of their turn inside your Spirit Totem." },
        { lvl: 14, name: "Faithful Summons", maxUses: 1, restType: "long", desc: "When reduced to 0 HP or incapacitated, automatically summon four CR 2 beasts to protect you (1/LR)." }
      ]
    },
    "Circle of Spores": {
      spells: { 2: ["Chill Touch"], 3: ["Blindness/Deafness", "Gentle Repose"], 5: ["Animate Dead", "Gaseous Form"], 7: ["Blight", "Confusion"], 9: ["Cloudkill", "Contagion"] },
      features: [
        { lvl: 2, name: "Halo of Spores", desc: "Reaction: deal 1d4 necrotic damage (1d6 at 6th, 1d8 at 10th, 1d10 at 14th) on a failed CON save to a creature within 10 ft." },
        { lvl: 2, name: "Symbiotic Entity", desc: "Action: expend Wild Shape for 4 x druid level temp HP, doubled Halo of Spores dice, and +1d6 necrotic on melee hits for 10 min." },
        { lvl: 6, name: "Fungal Infestation", desc: "Reaction when a Small/Medium beast or humanoid dies within 10 ft: animate it as a 1-HP zombie for 1 hour (WIS mod/LR)." },
        { lvl: 10, name: "Spreading Spores", desc: "Bonus action while Symbiotic Entity is active: throw a 10-ft cube of spores up to 30 ft." },
        { lvl: 14, name: "Fungal Body", desc: "Immune to blinded, deafened, frightened, poisoned, and critical hits (unless incapacitated)." }
      ]
    },
    "Circle of Stars": {
      spells: { 2: ["Guidance", "Guiding Bolt"] },
      features: [
        { lvl: 2, name: "Star Map", desc: "Learn Guidance and Guiding Bolt; cast Guiding Bolt PB times per long rest without expending a spell slot." },
        { lvl: 2, name: "Starry Form", desc: "Bonus action: expend Wild Shape for 10 min as Archer (bonus 1d8+WIS radiant), Chalice (extra 1d8+WIS heal), or Dragon (min 10 on INT/WIS/Concentration checks)." },
        { lvl: 6, name: "Cosmic Omen", desc: "Roll Weal (reaction +1d6) or Woe (reaction -1d6) after a long rest (PB uses/LR)." },
        { lvl: 10, name: "Twinkling Constellations", desc: "Archer and Chalice dice become 2d8, Dragon grants 20-ft hover flight, and you can switch constellations at the start of each turn." },
        { lvl: 14, name: "Full of Stars", desc: "While in Starry Form, gain resistance to bludgeoning, piercing, and slashing damage." }
      ]
    },
    "Circle of Wildfire": {
      spells: { 2: ["Burning Hands", "Cure Wounds"], 3: ["Flaming Sphere", "Scorching Ray"], 5: ["Plant Growth", "Revivify"], 7: ["Aura of Life", "Fire Shield"], 9: ["Flame Strike", "Mass Cure Wounds"] },
      features: [
        { lvl: 2, name: "Summon Wildfire Spirit", desc: "Action: expend Wild Shape to summon a Wildfire Spirit for 1 hour (2d6 fire burst on arrival, Fiery Teleportation bonus command)." },
        { lvl: 6, name: "Enhanced Bond", desc: "While your Wildfire Spirit is active, add 1d8 to one fire damage or healing roll, and cast spells from the spirit's space." },
        { lvl: 10, name: "Cauterizing Flames", desc: "Reaction when a creature dies within 30 ft: leave a flame that heals or deals 2d10 + WIS mod fire damage (PB/LR)." },
        { lvl: 14, name: "Blazing Revival", maxUses: 1, restType: "long", desc: "When you drop to 0 HP within 120 ft of your spirit, extinguish it to regain half your max HP and stand up (1/LR)." }
      ]
    }
  },

  Fighter: {
    "Arcane Archer": {
      features: [
        { lvl: 3, name: "Arcane Archer Lore", desc: "Gain Arcana or Nature proficiency and learn Prestidigitation or Druidcraft." },
        { lvl: 3, name: "Arcane Shot", maxUses: 2, restType: "short", desc: "Learn two Arcane Shot options (e.g. Banishing, Grasping, Seeking, Shadow Arrow); fire twice per short or long rest." },
        { lvl: 7, name: "Magic Arrow", desc: "Whenever you fire a nonmagical arrow from a shortbow or longbow, you can make it magical for the purpose of overcoming resistance and immunity to nonmagical attacks and damage." },
        { lvl: 7, name: "Curving Shot", desc: "Bonus Action: when you make an attack roll with a magic arrow and miss, reroll the attack roll against a different target within 60 feet of the original target." },
        { lvl: 10, name: "Additional Arcane Shot", desc: "Learn an additional Arcane Shot option (more at 15th and 18th)." },
        { lvl: 15, name: "Ever-Ready Shot", desc: "Regain 1 use of Arcane Shot if you roll initiative with none remaining." },
        { lvl: 18, name: "Improved Arcane Shots", desc: "All Arcane Shot damage effects scale up to their 18th-level dice." }
      ]
    },
    "Battle Master": {
      features: [
        { lvl: 3, name: "Combat Superiority", maxUses: 4, restType: "short", desc: "Gain 4 Superiority Dice (d8; d10 at 10th, d12 at 18th) and 3 maneuvers (recharges on Short Rest)." },
        { lvl: 3, name: "Student of War", desc: "Gain proficiency with one type of artisan's tools." },
        { lvl: 7, name: "Know Your Enemy", desc: "Spend 1 minute observing a creature to compare two combat statistics." },
        { lvl: 10, name: "Improved Combat Superiority", desc: "Superiority dice become d10s (d12s at 18th level)." },
        { lvl: 15, name: "Relentless", desc: "Regain 1 superiority die if you roll initiative with none remaining." },
        { lvl: 18, name: "Superiority Mastery", desc: "Superiority dice reach d12 and pool reaches 6 dice." }
      ]
    },
    Cavalier: {
      features: [
        { lvl: 3, name: "Bonus Proficiency (Cavalier)", desc: "Gain proficiency in Animal Handling, History, Insight, Performance, or Persuasion (or learn one language)." },
        { lvl: 3, name: "Born to the Saddle", desc: "Advantage on saving throws made to avoid falling off your mount; land on your feet if fallen <=10 ft; mounting/dismounting costs only 5 ft of movement." },
        { lvl: 3, name: "Unwavering Mark", desc: "Hit targets are marked: disadvantage on attacks vs others; bonus action special attack with +half fighter level damage if they hurt an ally (STR mod/LR)." },
        { lvl: 7, name: "Warding Maneuver", desc: "Reaction: add +1d8 AC to yourself or an adjacent ally and grant resistance on a hit (CON mod/LR)." },
        { lvl: 10, name: "Hold the Line", desc: "Creatures provoke OAs when moving 5 ft within your reach; OAs reduce target speed to 0." },
        { lvl: 15, name: "Ferocious Charger", desc: "Move 10 ft before hitting to force a STR save or knock target prone." },
        { lvl: 18, name: "Vigilant Defender", desc: "Take a special reaction on every creature's turn solely for opportunity attacks." }
      ]
    },
    Champion: {
      features: [
        { lvl: 3, name: "Improved Critical", desc: "Weapon attacks score a critical hit on a roll of 19 or 20." },
        { lvl: 7, name: "Remarkable Athlete", desc: "Add half PB (rounded up) to non-proficient STR, DEX, or CON checks; increase running long jump." },
        { lvl: 10, name: "Additional Fighting Style", desc: "Choose a second Fighting Style." },
        { lvl: 15, name: "Superior Critical", desc: "Weapon attacks score a critical hit on a roll of 18 to 20." },
        { lvl: 18, name: "Survivor", desc: "At the start of your turn while below half HP (and above 0), regain 5 + CON mod HP." }
      ]
    },
    "Echo Knight": {
      features: [
        { lvl: 3, name: "Manifest Echo", desc: "Bonus action: manifest a translucent echo within 15 ft; attack from its space, swap places for 15 ft movement, and make OAs from it." },
        { lvl: 3, name: "Unleash Incarnation", desc: "When taking the Attack action, make one additional melee attack from your echo's position (CON mod/LR)." },
        { lvl: 7, name: "Echo Avatar", desc: "Action: see and hear through your echo up to 1,000 ft away for 10 minutes." },
        { lvl: 10, name: "Shadow Martyr", maxUses: 1, restType: "short", desc: "Reaction: teleport your echo to intercept an attack aimed at another creature (1/SR)." },
        { lvl: 15, name: "Reclaim Potential", desc: "When your echo is destroyed by damage, gain 2d6 + CON mod temporary HP (CON mod/LR)." },
        { lvl: 18, name: "Legion of One", desc: "Maintain two echoes simultaneously and regain 1 Unleash Incarnation if rolling initiative with 0." }
      ]
    },
    "Eldritch Knight": {
      casterRole: "third",
      spellAbility: "INT",
      spellListClass: "Wizard",
      features: [
        { lvl: 3, name: "Spellcasting (Eldritch Knight)", desc: "Cast Wizard spells (primarily abjuration and evocation) using Intelligence." },
        { lvl: 3, name: "Weapon Bond", desc: "Bond with up to two weapons; cannot be disarmed and summon a bonded weapon as a bonus action." },
        { lvl: 7, name: "War Magic", desc: "When you use your action to cast a cantrip, make one weapon attack as a bonus action." },
        { lvl: 10, name: "Eldritch Strike", desc: "Creatures hit by your weapon attack have disadvantage on their next saving throw against a spell you cast." },
        { lvl: 15, name: "Arcane Charge", desc: "Teleport up to 30 ft to an unoccupied space when you use Action Surge." },
        { lvl: 18, name: "Improved War Magic", desc: "When you use your action to cast a spell, make one weapon attack as a bonus action." }
      ]
    },
    "Psi Warrior": {
      features: [
        { lvl: 3, name: "Psionic Power", desc: "Psionic Energy dice pool (2 x PB, d6 -> d8 at 5th, d10 at 11th, d12 at 17th) for Protective Field, Psionic Strike, and Telekinetic Movement." },
        { lvl: 7, name: "Telekinetic Adept", desc: "Unlock Psi-Powered Leap (fly 2x speed for 1 turn) and Telekinetic Thrust (push 10 ft or knock prone on Psionic Strike)." },
        { lvl: 10, name: "Guarded Mind", desc: "Gain psychic resistance and spend 1 Psionic die at the start of your turn to end charmed or frightened." },
        { lvl: 15, name: "Bulwark of Force", maxUses: 1, restType: "long", desc: "Bonus action: grant up to INT mod creatures within 30 ft half cover for 1 minute." },
        { lvl: 18, name: "Telekinetic Master", maxUses: 1, restType: "long", desc: "Cast Telekinesis once per long rest (or with a Psionic die) and make a bonus weapon attack while concentrating." }
      ]
    },
    "Purple Dragon Knight (Banneret)": {
      features: [
        { lvl: 3, name: "Rallying Cry", desc: "When you use Second Wind, up to three allies within 60 ft regain HP equal to your fighter level." },
        { lvl: 7, name: "Royal Envoy", desc: "Gain Persuasion proficiency (with doubled PB)." },
        { lvl: 10, name: "Inspiring Surge", desc: "When you use Action Surge, one ally within 60 ft (two at 18th) can make a reaction weapon attack." },
        { lvl: 15, name: "Bulwark", desc: "When you use Indomitable on an INT, WIS, or CHA save, one ally within 60 ft can also reroll the same save." }
      ]
    },
    "Rune Knight": {
      features: [
        { lvl: 3, name: "Bonus Proficiencies (Rune Knight)", desc: "Gain proficiency with smith's tools and learn to speak, read, and write Giant." },
        { lvl: 3, name: "Rune Carver", desc: "Inscribe 2 Giant runes into weapons/armor/shields after a Long Rest (3 @7, 4 @10, 5 @15): Cloud, Fire, Frost, Stone (Hill and Storm unlocked at 7th level); each rune recharges on Short or Long Rest." },
        { lvl: 3, name: "Giant's Might", desc: "Bonus action: become Large for 1 minute, gain STR check/save advantage, and deal +1d6 once/turn (PB/LR)." },
        { lvl: 7, name: "Runic Shield", desc: "Reaction: force an attacker within 60 ft to reroll a hit against an ally (PB/LR)." },
        { lvl: 10, name: "Great Stature", desc: "Giant's Might extra damage increases to 1d8." },
        { lvl: 15, name: "Master of Runes", desc: "Invoke each inscribed rune twice per short or long rest." },
        { lvl: 18, name: "Runic Juggernaut", desc: "Giant's Might can make you Huge with +5 ft reach and +1d10 damage." }
      ]
    },
    Samurai: {
      features: [
        { lvl: 3, name: "Bonus Proficiency (Samurai)", desc: "Gain proficiency in History, Insight, Performance, or Persuasion (or learn one language)." },
        { lvl: 3, name: "Fighting Spirit", maxUses: 3, restType: "long", desc: "Bonus Action: gain advantage on weapon attack rolls until end of your turn plus 5 Temporary HP (10 @10, 15 @15). 3 uses per Long Rest." },
        { lvl: 7, name: "Elegant Courtier", desc: "Add WIS modifier to Persuasion checks and gain Wisdom saving throw proficiency." },
        { lvl: 10, name: "Tireless Spirit", desc: "Regain 1 use of Fighting Spirit if you roll initiative with none remaining." },
        { lvl: 15, name: "Rapid Strike", desc: "Once per turn, forgo advantage on one weapon attack to make an additional weapon attack." },
        { lvl: 18, name: "Strength before Death", maxUses: 1, restType: "long", desc: "Reaction when reduced to 0 HP: immediately take one extra turn interrupting the current turn (1/LR)." }
      ]
    }
  },

  Monk: {
    "Way of the Ascendant Dragon": {
      features: [
        { lvl: 3, name: "Draconic Disciple", desc: "Change unarmed strike damage to acid, cold, fire, lightning, or poison; reroll failed Intimidation/Persuasion once/LR; learn Draconic." },
        { lvl: 3, name: "Breath of the Dragon", desc: "Replace one Attack action strike with a 20-ft cone or 30-ft line dealing 2 Martial Arts dice elemental damage (PB/LR, then 2 Ki)." },
        { lvl: 6, name: "Wings Unfurled", desc: "Gain a flying speed equal to walking speed until end of turn when using Step of the Wind (PB/LR)." },
        { lvl: 11, name: "Aspect of the Wyrm", maxUses: 1, restType: "long", desc: "Bonus action: 10-ft aura for 1 min granting elemental resistance or reaction fear pulse." },
        { lvl: 17, name: "Ascendant Aspect", desc: "Gain 10-ft blindsight, augmented 4-die breath weapon, and explosive retaliation when activating Aspect of the Wyrm." }
      ]
    },
    "Way of the Astral Self": {
      features: [
        { lvl: 3, name: "Arms of the Astral Self", desc: "Bonus action (1 Ki): summon spectral arms for 10 min with +5 ft reach, force damage, and WIS for STR checks/saves and unarmed strikes." },
        { lvl: 6, name: "Visage of the Astral Self", desc: "Bonus action (1 Ki): gain 120-ft magical darkvision, advantage on Insight/Intimidation, and projected voice." },
        { lvl: 11, name: "Body of the Astral Self", desc: "Reaction to deflect 1d10 + WIS elemental damage and deal +1 Martial Arts die once per turn." },
        { lvl: 17, name: "Awakened Astral Self", desc: "Bonus action (5 Ki): summon full astral form for +2 AC, a third Attack action unarmed strike, and regaining Ki when enemies die nearby." }
      ]
    },
    "Way of the Drunken Master": {
      features: [
        { lvl: 3, name: "Bonus Proficiencies (Drunken Master)", desc: "Gain proficiency in Performance and with brewer's supplies." },
        { lvl: 3, name: "Drunken Technique", desc: "Whenever you use Flurry of Blows, gain the benefit of the Disengage action and +10 feet walking speed until the end of the current turn." },
        { lvl: 6, name: "Tipsy Sway", desc: "Stand from prone for 5 ft movement; reaction (1 Ki) to redirect a missed melee attack at another creature within 5 ft." },
        { lvl: 11, name: "Drunkard's Luck", desc: "Spend 2 Ki to cancel disadvantage on an ability check, attack roll, or saving throw." },
        { lvl: 17, name: "Intoxicated Frenzy", desc: "Make up to three additional Flurry of Blows attacks against distinct targets." }
      ]
    },
    "Way of the Four Elements": {
      features: [
        { lvl: 3, name: "Disciple of the Elements", desc: "Learn Elemental Attunement plus one elemental discipline fueled by Ki (additional disciplines at 6th, 11th, and 17th)." },
        { lvl: 6, name: "Elemental Disciplines (2nd Tier)", desc: "Unlock higher-tier elemental disciplines such as Clench of the North Wind or Gong of the Summit." },
        { lvl: 11, name: "Elemental Disciplines (3rd Tier)", desc: "Unlock 3rd-tier disciplines such as Flames of the Phoenix or Ride the Wind." },
        { lvl: 17, name: "Elemental Disciplines (4th Tier)", desc: "Unlock capstone disciplines such as River of Hungry Flame or Wave of Rolling Earth." }
      ]
    },
    "Way of the Kensei": {
      features: [
        { lvl: 3, name: "Path of the Kensei", desc: "Designate one melee and one ranged kensei weapon; Agile Parry grants +2 AC after an unarmed strike, Kensei's Shot adds +1d4 ranged damage." },
        { lvl: 6, name: "One with the Blade", desc: "Kensei weapons count as magical; spend 1 Ki on a hit for Deft Strike (+1 Martial Arts die)." },
        { lvl: 11, name: "Sharpen the Blade", desc: "Bonus action (1 to 3 Ki): grant a nonmagical kensei weapon a +1 to +3 bonus to attack and damage for 1 minute." },
        { lvl: 17, name: "Unerring Accuracy", desc: "Once per turn, reroll a missed attack roll made with a monk weapon." }
      ]
    },
    "Way of the Long Death": {
      features: [
        { lvl: 3, name: "Touch of Death", desc: "When you reduce a creature within 5 ft to 0 HP, gain temp HP equal to WIS mod + monk level." },
        { lvl: 6, name: "Hour of Reaping", desc: "Action: creatures within 30 ft must pass a WIS save or be frightened until end of your next turn." },
        { lvl: 11, name: "Mastery of Death", desc: "Spend 1 Ki when reduced to 0 HP to drop to 1 HP instead." },
        { lvl: 17, name: "Touch of the Long Death", desc: "Action (1 to 10 Ki): touch a creature for 2d10 necrotic damage per Ki spent (CON save half)." }
      ]
    },
    "Way of Mercy": {
      features: [
        { lvl: 3, name: "Implements of Mercy", desc: "Gain Insight, Medicine, and herbalism kit proficiency." },
        { lvl: 3, name: "Hand of Healing", desc: "Action (1 Ki): touch a creature to restore HP equal to 1 roll of your Martial Arts die + WIS mod. You can also replace one Flurry of Blows unarmed strike with Hand of Healing without extra Ki." },
        { lvl: 3, name: "Hand of Harm", desc: "Once per turn when hitting with an unarmed strike, spend 1 Ki to deal extra necrotic damage equal to 1 roll of your Martial Arts die + WIS mod." },
        { lvl: 6, name: "Physician's Touch", desc: "Hand of Healing cures disease/conditions; Hand of Harm inflicts the poisoned condition without a save until your next turn." },
        { lvl: 11, name: "Flurry of Healing and Harm", desc: "Use Hand of Healing on both Flurry strikes and Hand of Harm once per turn during Flurry without extra Ki." },
        { lvl: 17, name: "Hand of Ultimate Mercy", maxUses: 1, restType: "long", desc: "Action (5 Ki): restore a creature dead within 24 hours to life with 4d10 + WIS mod HP (1/LR)." }
      ]
    },
    "Way of the Open Hand": {
      features: [
        { lvl: 3, name: "Open Hand Technique", desc: "Flurry of Blows hits can knock prone (DEX save), push 15 ft (STR save), or prevent reactions." },
        { lvl: 6, name: "Wholeness of Body", maxUses: 1, restType: "long", desc: "Action: regain HP equal to 3 x your monk level once per long rest." },
        { lvl: 11, name: "Tranquility", desc: "Gain the effect of a Sanctuary spell after a long rest." },
        { lvl: 17, name: "Quivering Palm", desc: "Spend 3 Ki on an unarmed hit to set lethal vibrations; later use an action for CON save or drop to 0 HP (10d10 necrotic on success)." }
      ]
    },
    "Way of Shadow": {
      features: [
        { lvl: 3, name: "Shadow Arts", desc: "Learn Minor Illusion; spend 2 Ki to cast Darkness, Darkvision, Pass without Trace, or Silence." },
        { lvl: 6, name: "Shadow Step", desc: "Bonus action in dim light/darkness: teleport 60 ft to dim light/darkness and gain advantage on your next melee attack." },
        { lvl: 11, name: "Cloak of Shadows", desc: "Action in dim light or darkness: become invisible until you attack, cast a spell, or enter bright light." },
        { lvl: 17, name: "Opportunist", desc: "Reaction: make a melee attack against a creature within 5 ft that is hit by an attack from someone else." }
      ]
    },
    "Way of the Sun Soul": {
      features: [
        { lvl: 3, name: "Radiant Sun Bolt", desc: "30-ft ranged spell attack using DEX dealing 1 Martial Arts die + DEX radiant damage; spend 1 Ki for two bonus bolts." },
        { lvl: 6, name: "Searing Arc Strike", desc: "Bonus action after Attack (2+ Ki): cast Burning Hands." },
        { lvl: 11, name: "Searing Sunburst", desc: "Action (0 to 3 Ki): 20-ft radiant burst within 150 ft for 2d6 (+2d6 per Ki) radiant damage (CON save negates)." },
        { lvl: 17, name: "Sun Shield", desc: "Emit bright sunlight and use a reaction when hit in melee to deal 5 + WIS mod radiant damage." }
      ]
    }
  },

  Paladin: {
    "Oath of the Ancients": {
      spells: { 3: ["Ensnaring Strike", "Speak with Animals"], 5: ["Moonbeam", "Misty Step"], 9: ["Plant Growth", "Protection from Energy"], 13: ["Ice Storm", "Stoneskin"], 17: ["Commune with Nature", "Tree Stride"] },
      features: [
        { lvl: 3, name: "Channel Divinity (Ancients)", desc: "Nature's Wrath (restrain a creature within 10 ft with spectral vines) or Turn the Faithless (turn fey and fiends within 30 ft)." },
        { lvl: 7, name: "Aura of Warding", desc: "You and friendly creatures within 10 ft (30 ft at 18th) have resistance to damage from spells." },
        { lvl: 15, name: "Undying Sentinel", maxUses: 1, restType: "long", desc: "When reduced to 0 HP and not killed outright, drop to 1 HP instead (1/LR)." },
        { lvl: 20, name: "Elder Champion", maxUses: 1, restType: "long", desc: "Action: for 1 minute regain 10 HP/turn, cast paladin spells as bonus actions, and impose disadvantage on saves vs your spells." }
      ]
    },
    "Oath of Conquest": {
      spells: { 3: ["Armor of Agathys", "Command"], 5: ["Hold Person", "Spiritual Weapon"], 9: ["Bestow Curse", "Fear"], 13: ["Dominate Beast", "Stoneskin"], 17: ["Cloudkill", "Dominate Person"] },
      features: [
        { lvl: 3, name: "Channel Divinity (Conquest)", desc: "Conquering Presence (frighten enemies within 30 ft) or Guided Strike (+10 to an attack roll)." },
        { lvl: 7, name: "Aura of Conquest", desc: "Creatures frightened of you within 10 ft (30 ft at 18th) have 0 speed and take half paladin level psychic damage at start of turn." },
        { lvl: 15, name: "Scornful Rebuke", desc: "Attackers who hit you take psychic damage equal to your CHA modifier." },
        { lvl: 20, name: "Invincible Conqueror", maxUses: 1, restType: "long", desc: "Action: for 1 minute gain resistance to all damage, an extra Attack action strike, and crits on 19-20." }
      ]
    },
    "Oath of the Crown": {
      spells: { 3: ["Command", "Compelled Duel"], 5: ["Warding Bond", "Zone of Truth"], 9: ["Aura of Vitality", "Spirit Guardians"], 13: ["Banishment", "Guardian of Faith"], 17: ["Circle of Power", "Geas"] },
      features: [
        { lvl: 3, name: "Channel Divinity (Crown)", desc: "Champion Challenge (creatures within 30 ft cannot move >30 ft away) or Turn the Tide (bonus heal 1d6 + CHA to allies at <=half HP)." },
        { lvl: 7, name: "Divine Allegiance", desc: "Reaction: absorb damage meant for a creature within 5 ft of you." },
        { lvl: 15, name: "Unyielding Spirit", desc: "Advantage on saving throws against being paralyzed or stunned." },
        { lvl: 20, name: "Exalted Champion", maxUses: 1, restType: "long", desc: "Action: for 1 hour gain resistance to nonmagical B/P/S and grant allies within 30 ft advantage on Death and WIS saves." }
      ]
    },
    "Oath of Devotion": {
      spells: { 3: ["Protection from Evil and Good", "Sanctuary"], 5: ["Lesser Restoration", "Zone of Truth"], 9: ["Beacon of Hope", "Dispel Magic"], 13: ["Freedom of Movement", "Guardian of Faith"], 17: ["Commune", "Flame Strike"] },
      features: [
        { lvl: 3, name: "Channel Divinity (Devotion)", desc: "Sacred Weapon (+CHA mod to attack rolls and bright light for 1 min) or Turn the Unholy (turn fiends and undead within 30 ft)." },
        { lvl: 7, name: "Aura of Devotion", desc: "You and friendly creatures within 10 ft (30 ft at 18th) cannot be charmed." },
        { lvl: 15, name: "Purity of Spirit", desc: "Always under the effects of a Protection from Evil and Good spell." },
        { lvl: 20, name: "Holy Nimbus", maxUses: 1, restType: "long", desc: "Action: emit 30-ft sunlight for 1 min dealing 10 radiant damage to enemies starting their turn inside." }
      ]
    },
    "Oath of Glory": {
      spells: { 3: ["Guiding Bolt", "Heroism"], 5: ["Enhance Ability", "Magic Weapon"], 9: ["Haste", "Protection from Energy"], 13: ["Compulsion", "Freedom of Movement"], 17: ["Commune", "Flame Strike"] },
      features: [
        { lvl: 3, name: "Channel Divinity (Glory)", desc: "Peerless Athlete (10-min adv on Athletics/Acrobatics, double lift/jump) or Inspiring Smite (distribute 2d8 + paladin level temp HP after smiting)." },
        { lvl: 7, name: "Aura of Alacrity", desc: "Your walking speed increases by +10 ft, and allies starting their turn within 5 ft (10 ft at 18th) gain +10 ft speed." },
        { lvl: 15, name: "Glorious Defense", desc: "Reaction: add CHA mod to AC of yourself or an ally within 10 ft and counterattack if the strike misses (CHA mod/LR)." },
        { lvl: 20, name: "Living Legend", maxUses: 1, restType: "long", desc: "Bonus action: for 1 minute gain adv on CHA checks, turn one missed attack per turn into a hit, and reroll failed saves as a reaction." }
      ]
    },
    "Oath of Redemption": {
      spells: { 3: ["Sanctuary", "Sleep"], 5: ["Calm Emotions", "Hold Person"], 9: ["Counterspell", "Hypnotic Pattern"], 13: ["Otiluke's Resilient Sphere", "Stoneskin"], 17: ["Hold Monster", "Wall of Force"] },
      features: [
        { lvl: 3, name: "Channel Divinity (Redemption)", desc: "Emissary of Peace (+5 Persuasion for 10 min) or Rebuke the Violent (reaction to mirror radiant damage back at an attacker)." },
        { lvl: 7, name: "Aura of the Guardian", desc: "Reaction: take damage meant for an ally within 10 ft (30 ft at 18th)." },
        { lvl: 15, name: "Protective Spirit", desc: "Regain 1d6 + half paladin level HP at end of turn if below half max HP." },
        { lvl: 20, name: "Emissary of Redemption", desc: "Passive resistance to all damage from creatures you have not attacked, reflecting half back as radiant." }
      ]
    },
    "Oath of Vengeance": {
      spells: { 3: ["Bane", "Hunter's Mark"], 5: ["Hold Person", "Misty Step"], 9: ["Haste", "Protection from Energy"], 13: ["Banishment", "Dimension Door"], 17: ["Hold Monster", "Scrying"] },
      features: [
        { lvl: 3, name: "Channel Divinity (Vengeance)", desc: "Abjure Enemy (frighten/halt a creature within 60 ft) or Vow of Enmity (bonus action: advantage on all attacks vs one target within 10 ft for 1 min)." },
        { lvl: 7, name: "Relentless Avenger", desc: "Move up to half your speed without provoking OAs after hitting with an opportunity attack." },
        { lvl: 15, name: "Soul of Vengeance", desc: "Reaction: make a melee attack when your Vow of Enmity target makes an attack." },
        { lvl: 20, name: "Avenging Angel", maxUses: 1, restType: "long", desc: "Action: gain 60-ft fly speed and a 30-ft aura of menace for 1 hour." }
      ]
    },
    "Oath of the Watchers": {
      spells: { 3: ["Alarm", "Detect Magic"], 5: ["Moonbeam", "See Invisibility"], 9: ["Counterspell", "Nondetection"], 13: ["Aura of Purity", "Banishment"], 17: ["Hold Monster", "Scrying"] },
      features: [
        { lvl: 3, name: "Channel Divinity (Watchers)", desc: "Watcher's Will (grant CHA mod allies adv on INT/WIS/CHA saves for 1 min) or Abjure the Extraplanar (turn aberrations, celestials, elementals, fey, fiends)." },
        { lvl: 7, name: "Aura of the Sentinel", desc: "You and allies within 10 ft (30 ft at 18th) add your Proficiency Bonus to initiative rolls." },
        { lvl: 15, name: "Vigilant Rebuke", desc: "Reaction when you or an ally succeeds on an INT/WIS/CHA save: deal 2d8 + CHA force damage to the source." },
        { lvl: 20, name: "Mortal Bulwark", maxUses: 1, restType: "long", desc: "Bonus action: for 1 minute gain 120-ft truesight, adv vs extraplanar foes, and banish hit creatures on a failed CHA save." }
      ]
    },
    Oathbreaker: {
      spells: { 3: ["Hellish Rebuke", "Inflict Wounds"], 5: ["Crown of Madness", "Darkness"], 9: ["Animate Dead", "Bestow Curse"], 13: ["Blight", "Confusion"], 17: ["Contagion", "Dominate Person"] },
      features: [
        { lvl: 3, name: "Channel Divinity (Oathbreaker)", desc: "Control Undead (command an undead with CR < paladin level for 24 hr) or Dreadful Aspect (frighten enemies within 30 ft)." },
        { lvl: 7, name: "Aura of Hate", desc: "You and fiends/undead within 10 ft (30 ft at 18th) add your CHA modifier to melee weapon damage rolls." },
        { lvl: 15, name: "Supernatural Resistance", desc: "Resistance to nonmagical bludgeoning, piercing, and slashing damage." },
        { lvl: 20, name: "Dread Lord", maxUses: 1, restType: "long", desc: "Action: 30-ft aura of gloom for 1 min dealing 4d10 psychic to frightened foes plus bonus shadow strike." }
      ]
    }
  },

  Ranger: {
    "Beast Master": {
      features: [
        { lvl: 3, name: "Ranger's Companion", desc: "PHB '14 Base: Bond with a beast of CR 1/4 or lower (Medium or smaller). Add your Proficiency Bonus to its AC, attacks, damage, and proficient skills/saves; command it to Attack using your Action (or sacrifice one attack starting at 5th level)." },
        { lvl: 3, name: "Primal Companion", optional: true, replaces: "Ranger's Companion", source: "TCoE", desc: "TCoE Optional Replacement: Summon a Beast of the Land, Sea, or Sky imbued with primal magic; command it via your Bonus Action (or sacrifice one Attack action attack) and revive it within 1 hour using any spell slot." },
        { lvl: 7, name: "Exceptional Training", desc: "Your beast's attacks count as magical, and it can Dash, Disengage, or Help as a bonus action." },
        { lvl: 11, name: "Bestial Fury", desc: "Your companion can make two attacks when commanded to take the Attack action." },
        { lvl: 15, name: "Share Spells", desc: "When you cast a spell targeting yourself, you can also affect your beast companion within 30 ft." }
      ]
    },
    Drakewarden: {
      features: [
        { lvl: 3, name: "Draconic Gift", desc: "Learn Thaumaturgy and Draconic (or another language)." },
        { lvl: 3, name: "Drake Companion", desc: "Action: summon a Small drake (acid, cold, fire, lightning, or poison) commanded via bonus action; reaction Infused Strikes adds +1d6 elemental damage." },
        { lvl: 7, name: "Bond of Fang and Scale", desc: "Drake grows to Medium (mountable), gains 40-ft fly/swim speed, +1d6 elemental bite, and grants you resistance to its damage type." },
        { lvl: 11, name: "Drake's Breath", maxUses: 1, restType: "long", desc: "Action: exhale a 30-ft cone dealing 8d6 elemental damage (10d6 at 15th; DEX save half; reusable with 3rd+ slot)." },
        { lvl: 15, name: "Perfected Bond", desc: "Drake grows to Large (can fly while ridden), bite adds +2d6, and Reflexive Resistance halves damage as a reaction (PB/LR)." }
      ]
    },
    "Fey Wanderer": {
      spells: { 3: ["Charm Person"], 5: ["Misty Step"], 9: ["Dispel Magic"], 13: ["Dimension Door"], 17: ["Mislead"] },
      features: [
        { lvl: 3, name: "Fey Wanderer Magic", desc: "Learn extra Fey Wanderer spells (Charm Person, Misty Step, Dispel Magic, Dimension Door, Mislead) at levels 3, 5, 9, 13, and 17." },
        { lvl: 3, name: "Dreadful Strikes", desc: "Once per turn per target on a weapon hit, deal an extra 1d4 psychic damage (1d6 at 11th level)." },
        { lvl: 3, name: "Otherworldly Glamour", desc: "Add your Wisdom modifier to Charisma checks and gain Deception, Performance, or Persuasion proficiency." },
        { lvl: 7, name: "Beguiling Twist", desc: "Advantage on saves vs charmed/frightened; reaction when someone succeeds on a save vs charm/fear within 120 ft to redirect it to another target." },
        { lvl: 11, name: "Fey Reinforcements", desc: "Learn Summon Fey; cast once per long rest without a slot or concentration (1 minute duration)." },
        { lvl: 15, name: "Misty Wanderer", desc: "Cast Misty Step WIS mod times per long rest without a slot and bring one willing ally within 5 ft." }
      ]
    },
    "Gloom Stalker": {
      spells: { 3: ["Disguise Self"], 5: ["Rope Trick"], 9: ["Fear"], 13: ["Greater Invisibility"], 17: ["Seeming"] },
      features: [
        { lvl: 3, name: "Gloom Stalker Magic", desc: "Learn extra Gloom Stalker spells (Disguise Self, Rope Trick, Fear, Greater Invisibility, Seeming) at ranger levels 3, 5, 9, 13, and 17." },
        { lvl: 3, name: "Dread Ambusher", desc: "Add your Wisdom modifier to initiative rolls. On your first turn of combat, gain +10 ft walking speed and one extra weapon attack dealing +1d8 damage." },
        { lvl: 3, name: "Umbral Sight", desc: "Gain 60-ft Darkvision (+30 ft if you already have it). While in darkness, you are invisible to any creature relying on darkvision to see you." },
        { lvl: 7, name: "Iron Mind", desc: "Gain proficiency in Wisdom saving throws (or Intelligence/Charisma if already proficient in Wisdom)." },
        { lvl: 11, name: "Stalker's Flurry", desc: "Once on each of your turns when you miss with a weapon attack, make another weapon attack as part of the same action." },
        { lvl: 15, name: "Shadowy Dodge", desc: "Reaction when a creature makes an attack roll against you without advantage: impose disadvantage on that attack roll." }
      ]
    },
    "Horizon Walker": {
      spells: { 3: ["Protection from Evil and Good"], 5: ["Misty Step"], 9: ["Haste"], 13: ["Banishment"], 17: ["Teleportation Circle"] },
      features: [
        { lvl: 3, name: "Horizon Walker Magic", desc: "Learn extra Horizon Walker spells (Protection from Evil and Good, Misty Step, Haste, Banishment, Teleportation Circle) at levels 3, 5, 9, 13, and 17." },
        { lvl: 3, name: "Detect Portal", maxUses: 1, restType: "short", desc: "Action: sense the distance and direction to the closest planar portal within 1 mile (1/SR)." },
        { lvl: 3, name: "Planar Warrior", desc: "Bonus action: convert your next weapon hit this turn against a target within 30 ft to force damage and deal +1d8 force (+2d8 at 11th)." },
        { lvl: 7, name: "Ethereal Step", maxUses: 1, restType: "short", desc: "Bonus action: cast Etherealness until the end of the current turn (1/SR)." },
        { lvl: 11, name: "Distant Strike", desc: "Teleport up to 10 ft before each Attack action strike; if you attack two different creatures, make a third attack against a third creature." },
        { lvl: 15, name: "Spectral Defense", desc: "Reaction when you take damage from an attack: gain resistance to all of that attack's damage." }
      ]
    },
    Hunter: {
      features: [
        { lvl: 3, name: "Hunter's Prey", desc: "Choose Colossus Slayer (+1d8 once/turn vs injured target), Giant Killer (reaction attack vs Large+ foe), or Horde Breaker (extra attack vs adjacent foe)." },
        { lvl: 7, name: "Defensive Tactics", desc: "Choose Escape the Horde (disadv on OAs), Multiattack Defense (+4 AC vs subsequent attacks), or Steel Will (adv vs frightened)." },
        { lvl: 11, name: "Multiattack", desc: "Choose Volley (ranged attack against every enemy in a 10-ft radius) or Whirlwind Attack (melee attack against every enemy within 5 ft)." },
        { lvl: 15, name: "Superior Hunter's Defense", desc: "Choose Evasion, Stand Against the Tide, or Uncanny Dodge." }
      ]
    },
    "Monster Slayer": {
      spells: { 3: ["Protection from Evil and Good"], 5: ["Zone of Truth"], 9: ["Magic Circle"], 13: ["Banishment"], 17: ["Hold Monster"] },
      features: [
        { lvl: 3, name: "Monster Slayer Magic", desc: "Learn extra Monster Slayer spells (Protection from Evil and Good, Zone of Truth, Magic Circle, Banishment, Hold Monster) at levels 3, 5, 9, 13, and 17." },
        { lvl: 3, name: "Hunter's Sense", desc: "Action: learn a creature's damage immunities, resistances, and vulnerabilities within 60 ft (WIS mod/LR)." },
        { lvl: 3, name: "Slayer's Prey", desc: "Bonus action: designate one creature within 60 ft to take +1d6 damage from your first weapon hit each turn." },
        { lvl: 7, name: "Supernatural Defense", desc: "Add 1d6 to any saving throw or grapple escape check forced by your Slayer's Prey." },
        { lvl: 11, name: "Magic-User's Nemesis", maxUses: 1, restType: "short", desc: "Reaction: force a spellcaster or teleporter within 60 ft to pass a WIS save or have the effect fail (1/SR)." },
        { lvl: 15, name: "Slayer's Counter", desc: "Reaction when your Slayer's Prey forces a saving throw: make one weapon attack; if it hits, you automatically succeed on the save." }
      ]
    },
    Swarmkeeper: {
      spells: { 3: ["Faerie Fire", "Mage Hand"], 5: ["Web"], 9: ["Gaseous Form"], 13: ["Arcane Eye"], 17: ["Insect Plague"] },
      features: [
        { lvl: 3, name: "Swarmkeeper Magic", desc: "Learn Mage Hand plus Faerie Fire, Web, Gaseous Form, Arcane Eye, and Insect Plague at ranger levels 3, 5, 9, 13, and 17." },
        { lvl: 3, name: "Gathered Swarm", desc: "Once per turn on a weapon hit, deal +1d6 piercing, push target 15 ft (STR save), or move yourself 5 ft horizontally." },
        { lvl: 7, name: "Writhing Tide", desc: "Bonus action: gain a 10-ft hover flying speed for 1 minute (PB/LR)." },
        { lvl: 11, name: "Mighty Swarm", desc: "Gathered Swarm damage becomes 1d8, push can knock prone, and self-move grants half cover until your next turn." },
        { lvl: 15, name: "Swarming Dispersal", desc: "Reaction when taking damage: gain resistance to that damage and teleport 30 ft (PB/LR)." }
      ]
    }
  },

  Rogue: {
    "Arcane Trickster": {
      casterRole: "third",
      spellAbility: "INT",
      spellListClass: "Wizard",
      spells: { 3: ["Mage Hand"] },
      features: [
        { lvl: 3, name: "Spellcasting (Arcane Trickster)", desc: "Cast Wizard spells (primarily enchantment and illusion) using Intelligence." },
        { lvl: 3, name: "Mage Hand Legerdemain", desc: "Your Mage Hand is invisible and can pick locks, disarm traps, and pick pockets at range using Cunning Action." },
        { lvl: 9, name: "Magical Ambush", desc: "If hidden when you cast a spell, targets have disadvantage on their initial saving throw." },
        { lvl: 13, name: "Versatile Trickster", desc: "Bonus action: distract a creature within 5 ft of your Mage Hand to gain advantage on attacks against it." },
        { lvl: 17, name: "Spell Thief", maxUses: 1, restType: "long", desc: "Reaction: negate a spell targeting you (failed save) and steal knowledge of how to cast it for 8 hours (1/LR)." }
      ]
    },
    Assassin: {
      features: [
        { lvl: 3, name: "Bonus Proficiencies (Assassin)", desc: "Gain proficiency with the disguise kit and poisoner's kit." },
        { lvl: 3, name: "Assassinate", desc: "Advantage on attacks against creatures that have not acted yet; any hit against a surprised creature is an automatic critical hit." },
        { lvl: 9, name: "Infiltration Expertise", desc: "Spend 7 days and 25 gp to establish an unassailable false identity." },
        { lvl: 13, name: "Impostor", desc: "Unerringly mimic another person's speech, writing, and behavior after 3 hours of study." },
        { lvl: 17, name: "Death Strike", desc: "Surprised targets hit by your attack must pass a CON save or take double damage." }
      ]
    },
    Inquisitive: {
      features: [
        { lvl: 3, name: "Ear for Deceit", desc: "Whenever you make a WIS (Insight) check to determine whether a creature is lying, treat a d20 roll of 7 or lower as an 8." },
        { lvl: 3, name: "Eye for Detail", desc: "Use Cunning Action (Bonus Action) to make a WIS (Perception) check to spot hidden creatures/objects or an INT (Investigation) check to uncover/decipher clues." },
        { lvl: 3, name: "Insightful Fighting", desc: "Bonus action: Insight vs Deception lets you Sneak Attack the target for 1 minute without needing advantage." },
        { lvl: 9, name: "Steady Eye", desc: "Advantage on Perception and Investigation checks if you move no more than half your speed." },
        { lvl: 13, name: "Unerring Eye", desc: "Action: sense illusions, shapechangers, and deceptive magic within 30 ft (WIS mod/LR)." },
        { lvl: 17, name: "Eye for Weakness", desc: "Deal +3d6 Sneak Attack damage against targets affected by Insightful Fighting." }
      ]
    },
    Mastermind: {
      features: [
        { lvl: 3, name: "Master of Intrigue", desc: "Gain disguise kit, forgery kit, one gaming set, two languages, and speech mimicry." },
        { lvl: 3, name: "Master of Tactics", desc: "Use the Help action as a bonus action, including to aid an attack against a target within 30 ft." },
        { lvl: 9, name: "Insightful Manipulator", desc: "Spend 1 minute observing a creature to learn two of its mental stats or class levels." },
        { lvl: 13, name: "Misdirection", desc: "Reaction while behind cover: redirect an attack against you to the creature providing cover." },
        { lvl: 17, name: "Soul of Deceit", desc: "Immune to telepathy and lie-detecting magic unless you allow it." }
      ]
    },
    Phantom: {
      features: [
        { lvl: 3, name: "Whispers of the Dead", desc: "Gain one floating skill or tool proficiency that you can change after any short or long rest." },
        { lvl: 3, name: "Wails from the Grave", desc: "After dealing Sneak Attack damage, deal half your Sneak Attack dice as necrotic damage to a second creature within 30 ft (PB/LR)." },
        { lvl: 9, name: "Tokens of the Departed", desc: "Reaction when a creature dies within 30 ft: capture a soul trinket (adv on Death/CON saves, fuel Wails from the Grave, or ask the spirit a question)." },
        { lvl: 13, name: "Ghost Walk", maxUses: 1, restType: "long", desc: "Bonus action: for 10 min gain 10-ft hover flight, disadvantage on attacks against you, and move through solid objects." },
        { lvl: 17, name: "Death's Friend", desc: "Wails from the Grave also damages the primary target, and you regain a soul trinket after a long rest if you have none." }
      ]
    },
    Scout: {
      features: [
        { lvl: 3, name: "Skirmisher", desc: "Reaction when an enemy ends its turn within 5 ft: move up to half your speed without provoking OAs." },
        { lvl: 3, name: "Survivalist", desc: "Gain Nature and Survival proficiencies with doubled Proficiency Bonus." },
        { lvl: 9, name: "Superior Mobility", desc: "Walking speed increases by +10 ft (also applies to climb/swim speed)." },
        { lvl: 13, name: "Ambush Master", desc: "Advantage on initiative rolls; the first creature you hit on round 1 grants all attacks against it advantage until your next turn." },
        { lvl: 17, name: "Sudden Strike", desc: "Bonus action attack after Attack action that can also trigger Sneak Attack on a second target." }
      ]
    },
    Soulknife: {
      features: [
        { lvl: 3, name: "Psionic Power (Soulknife)", desc: "Psionic Energy dice (2 x PB) for Psi-Bolstered Knack (add die to failed proficient checks) and Psychic Whispers (telepathy)." },
        { lvl: 3, name: "Psychic Blades", desc: "Manifest 1d6 psychic finesse thrown (60 ft) blades during Attack action and make a 1d4 bonus action off-hand blade attack." },
        { lvl: 9, name: "Soul Blades", desc: "Homing Strikes (add Psionic die to missed Psychic Blade attack) and Psychic Teleportation (bonus teleport 10 x die ft)." },
        { lvl: 13, name: "Psychic Veil", maxUses: 1, restType: "long", desc: "Action: become invisible for 1 hour (1/LR or 1 Psionic die)." },
        { lvl: 17, name: "Rend Mind", maxUses: 1, restType: "long", desc: "When dealing Sneak Attack with a Psychic Blade, force a WIS save or stun the target for 1 minute (1/LR or 3 Psionic dice)." }
      ]
    },
    Swashbuckler: {
      features: [
        { lvl: 3, name: "Fancy Footwork", desc: "Creatures you make a melee attack against cannot make opportunity attacks against you for the rest of your turn." },
        { lvl: 3, name: "Rakish Audacity", desc: "Add CHA modifier to initiative; trigger Sneak Attack in 1-on-1 melee within 5 ft without needing advantage." },
        { lvl: 9, name: "Panache", desc: "Action: Persuasion vs Insight to taunt a hostile target (disadv vs others) or charm a non-hostile target for 1 min." },
        { lvl: 13, name: "Elegant Maneuver", desc: "Bonus action: gain advantage on your next Acrobatics or Athletics check this turn." },
        { lvl: 17, name: "Master Duelist", maxUses: 1, restType: "short", desc: "Reroll a missed attack roll with advantage once per short or long rest." }
      ]
    },
    Thief: {
      features: [
        { lvl: 3, name: "Fast Hands", desc: "Use the Bonus Action granted by Cunning Action to make a DEX (Sleight of Hand) check, use Thieves' Tools to disarm traps/open locks, or take the Use an Object action." },
        { lvl: 3, name: "Second-Story Work", desc: "Climbing no longer costs extra movement, and when you make a running jump, distance covered increases by a number of feet equal to your DEX modifier." },
        { lvl: 9, name: "Supreme Sneak", desc: "Advantage on Stealth checks if you move no more than half your speed on the same turn." },
        { lvl: 13, name: "Use Magic Device", desc: "Ignore all class, race, and level requirements on the use of magic items." },
        { lvl: 17, name: "Thief's Reflexes", desc: "Take two turns during the first round of any combat (at your normal initiative and at initiative minus 10)." }
      ]
    }
  },

  Sorcerer: {
    "Aberrant Mind": {
      spells: { 1: ["Arms of Hadar", "Dissonant Whispers", "Mind Sliver"], 3: ["Calm Emotions", "Detect Thoughts"], 5: ["Hunger of Hadar", "Sending"], 7: ["Evard's Black Tentacles", "Summon Aberration"], 9: ["Rary's Telepathic Bond", "Telekinesis"] },
      features: [
        { lvl: 1, name: "Telepathic Speech", desc: "Bonus action: form a telepathic link with a creature within 30 ft for sorcerer level minutes." },
        { lvl: 1, name: "Psionic Spells", desc: "Learn expanded psionic spells at levels 1, 3, 5, 7, and 9." },
        { lvl: 6, name: "Psionic Sorcery", desc: "When casting any spell of 1st level or higher from your Psionic Spells feature, cast it by expending Sorcery Points equal to the spell's level (no V, S, or non-costly M components required)." },
        { lvl: 6, name: "Psychic Defenses", desc: "Gain resistance to psychic damage and advantage on saving throws against being charmed or frightened." },
        { lvl: 14, name: "Revelation in Flesh", desc: "Spend 1+ Sorcery Points as a bonus action for 10-min see invisibility, flight, swim/breathe, or squeeze through 1-inch spaces." },
        { lvl: 18, name: "Warping Implosion", maxUses: 1, restType: "long", desc: "Action: teleport 120 ft and pull enemies within 30 ft of origin for 3d10 force damage (1/LR or 5 SP)." }
      ]
    },
    "Clockwork Soul": {
      spells: { 1: ["Alarm", "Protection from Evil and Good"], 3: ["Aid", "Lesser Restoration"], 5: ["Dispel Magic", "Protection from Energy"], 7: ["Freedom of Movement", "Summon Construct"], 9: ["Greater Restoration", "Wall of Force"] },
      features: [
        { lvl: 1, name: "Clockwork Magic", desc: "Learn expanded Mechanus spells at levels 1, 3, 5, 7, and 9." },
        { lvl: 1, name: "Restore Balance", desc: "Reaction: cancel advantage or disadvantage on a roll within 60 ft (PB/LR)." },
        { lvl: 6, name: "Bastion of Law", desc: "Action (1 to 5 SP): create a ward of d8s around a creature to reduce incoming damage." },
        { lvl: 14, name: "Trance of Order", maxUses: 1, restType: "long", desc: "Bonus action: for 1 minute attacks vs you have no advantage and your d20 rolls of 9 or lower become 10 (1/LR or 5 SP)." },
        { lvl: 18, name: "Clockwork Cavalcade", maxUses: 1, restType: "long", desc: "Action: 30-ft cube restores 100 HP divided among creatures, repairs objects, and dispels spells of 6th level or lower (1/LR or 7 SP)." }
      ]
    },
    "Divine Soul": {
      spells: { 1: ["Cure Wounds", "Bless", "Inflict Wounds", "Bane", "Protection from Evil and Good"] },
      features: [
        { lvl: 1, name: "Divine Magic", desc: "Choose spells from both the Cleric and Sorcerer spell lists and learn one Affinity bonus spell." },
        { lvl: 1, name: "Favored by the Gods", maxUses: 1, restType: "short", desc: "Add 2d4 to a failed saving throw or missed attack roll once per short or long rest." },
        { lvl: 6, name: "Empowered Healing", desc: "Spend 1 Sorcery Point to reroll any healing dice rolled by yourself or an ally within 5 ft." },
        { lvl: 14, name: "Otherworldly Wings", desc: "Bonus action: manifest spectral wings granting a 30-ft flying speed." },
        { lvl: 18, name: "Unearthly Recovery", maxUses: 1, restType: "long", desc: "Bonus action when below half HP: regain half your max HP (1/LR)." }
      ]
    },
    "Draconic Bloodline": {
      features: [
        { lvl: 1, name: "Dragon Ancestor", desc: "Learn Draconic and double Proficiency Bonus on CHA checks with dragons; choose a draconic damage type." },
        { lvl: 1, name: "Draconic Resilience", desc: "Max HP increases by +1 per sorcerer level, and unarmored AC equals 13 + DEX modifier." },
        { lvl: 6, name: "Elemental Affinity", desc: "Add CHA modifier to one damage roll of your draconic element; spend 1 SP for 1-hour resistance." },
        { lvl: 14, name: "Dragon Wings", desc: "Bonus action: sprout dragon wings granting a flying speed equal to your current speed." },
        { lvl: 18, name: "Draconic Presence", desc: "Action (5 SP): 60-ft aura for 1 min charming or frightening creatures on a failed WIS save." }
      ]
    },
    "Lunar Sorcery": {
      spells: { 1: ["Sacred Flame", "Shield", "Ray of Sickness", "Color Spray"], 3: ["Lesser Restoration", "Blindness/Deafness", "Alter Self"], 5: ["Dispel Magic", "Vampiric Touch", "Phantom Steed"], 7: ["Death Ward", "Confusion", "Hallucinatory Terrain"], 9: ["Rary's Telepathic Bond", "Hold Monster", "Mislead"] },
      features: [
        { lvl: 1, name: "Lunar Embodiment", desc: "Learn extra Lunar Spells and choose Full, New, or Crescent Moon phase after each Long Rest (switching spells prepared)." },
        { lvl: 1, name: "Moon Fire", desc: "Learn the Sacred Flame cantrip, which doesn't count against cantrips known and can target two creatures within 5 ft of each other." },
        { lvl: 6, name: "Lunar Boons", maxUses: 2, usesFormula: "pb", restType: "long", desc: "Reduce the Sorcery Point cost of Metamagic used on spells from your current Lunar Phase schools by 1 (PB uses per Long Rest)." },
        { lvl: 6, name: "Waxing and Waning", desc: "Spend 1 Sorcery Point as a Bonus Action to change your Lunar Phase to another phase." },
        { lvl: 14, name: "Lunar Empowerment", desc: "Gain passive Full (bright light + adv on Investigation/Perception), New (adv on Stealth + enemy attack disadv in dim light), or Crescent (necrotic/radiant resistance) buffs." },
        { lvl: 18, name: "Lunar Phenomenon", maxUses: 1, restType: "long", desc: "Bonus action: unleash a phase-specific burst of blinding light/healing, necrotic darkness, or teleportation (1/LR or 5 SP)." }
      ]
    },
    "Shadow Magic": {
      spells: { 3: ["Darkness"] },
      features: [
        { lvl: 1, name: "Eyes of the Dark", desc: "Gain 120-ft Darkvision; at 3rd level learn Darkness and see through Darkness you cast with 2 SP." },
        { lvl: 1, name: "Strength of the Grave", maxUses: 1, restType: "long", desc: "When reduced to 0 HP (not radiant/crit), pass a CHA save (DC 5 + damage) to drop to 1 HP instead (1/LR)." },
        { lvl: 6, name: "Hound of Ill Omen", desc: "Bonus action (3 SP): summon a dire wolf shadow hound that imposes disadvantage on its target's saves against your spells." },
        { lvl: 14, name: "Shadow Walk", desc: "Bonus action in dim light/darkness: teleport 120 ft to another dimly lit or dark space." },
        { lvl: 18, name: "Umbral Form", desc: "Bonus action (6 SP): for 1 minute gain resistance to all damage except force/radiant and move through objects." }
      ]
    },
    "Storm Sorcery": {
      features: [
        { lvl: 1, name: "Wind Speaker", desc: "You can speak, read, and write Primordial (including Aquan, Auran, Ignan, and Terran dialects)." },
        { lvl: 1, name: "Tempestuous Magic", desc: "Bonus Action: immediately before or after casting a spell of 1st level or higher, fly up to 10 feet without provoking opportunity attacks." },
        { lvl: 6, name: "Heart of the Storm", desc: "Gain resistance to lightning and thunder damage. When casting a 1st+ level spell dealing lightning or thunder damage, deal half Sorcerer level lightning/thunder damage to chosen creatures within 10 ft." },
        { lvl: 6, name: "Storm Guide", desc: "Action: stop rain within 20 ft of you (or bonus action to redirect wind direction within 100 ft until end of your next turn)." },
        { lvl: 14, name: "Storm's Fury", desc: "Reaction when hit in melee: deal sorcerer level lightning damage and push 20 ft (STR save)." },
        { lvl: 18, name: "Wind Soul", desc: "Gain lightning/thunder immunity and 60-ft fly speed (share 30-ft flight with allies once/SR)." }
      ]
    },
    "Wild Magic": {
      features: [
        { lvl: 1, name: "Wild Magic Surge", desc: "Immediately after you cast a sorcerer spell of 1st level or higher, the DM can have you roll a d20; on a 1, roll on the Wild Magic Surge table." },
        { lvl: 1, name: "Tides of Chaos", maxUses: 1, restType: "long", desc: "Gain advantage on one attack roll, ability check, or saving throw once per Long Rest (the DM can trigger a Wild Magic Surge to restore this use)." },
        { lvl: 6, name: "Bend Luck", desc: "Reaction (2 SP): add or subtract 1d4 from another creature's attack, check, or save within 30 ft." },
        { lvl: 14, name: "Controlled Chaos", desc: "Roll twice on the Wild Magic Surge table and choose either result." },
        { lvl: 18, name: "Spell Bombardment", desc: "When rolling max on a spell damage die, roll it again and add the result once per turn." }
      ]
    }
  },

  Warlock: {
    "The Archfey": {
      spells: { 1: ["Faerie Fire", "Sleep"], 3: ["Calm Emotions", "Phantasmal Force"], 5: ["Blink", "Plant Growth"], 7: ["Dominate Beast", "Greater Invisibility"], 9: ["Dominate Person", "Seeming"] },
      features: [
        { lvl: 1, name: "Fey Presence", maxUses: 1, restType: "short", desc: "Action: charm or frighten creatures in a 10-ft cube until end of your next turn on a failed WIS save (1/SR)." },
        { lvl: 6, name: "Misty Escape", maxUses: 1, restType: "short", desc: "Reaction when damaged: turn invisible and teleport up to 60 ft (1/SR)." },
        { lvl: 10, name: "Beguiling Defenses", desc: "Immune to being charmed; reaction to turn a charm attempt back on the caster." },
        { lvl: 14, name: "Dark Delirium", maxUses: 1, restType: "short", desc: "Action: plunge a creature within 60 ft into an illusory realm for 1 minute on a failed WIS save (1/SR)." }
      ]
    },
    "The Celestial": {
      cantrips: ["Light", "Sacred Flame"],
      spells: { 1: ["Cure Wounds", "Guiding Bolt"], 3: ["Flaming Sphere", "Lesser Restoration"], 5: ["Daylight", "Revivify"], 7: ["Guardian of Faith", "Wall of Fire"], 9: ["Flame Strike", "Greater Restoration"] },
      features: [
        { lvl: 1, name: "Bonus Cantrips (The Celestial)", desc: "Learn the Light and Sacred Flame cantrips (they count as warlock cantrips for you and don't count against cantrips known)." },
        { lvl: 1, name: "Healing Light", maxUses: 2, usesFormula: "1+lvl", restType: "long", desc: "Bonus Action: heal a creature within 60 ft by spending d6s from a pool equal to 1 + Warlock level (max dice spent per turn = CHA mod, min 1)." },
        { lvl: 6, name: "Radiant Soul", desc: "Gain radiant resistance and add CHA modifier to one radiant or fire spell damage roll." },
        { lvl: 10, name: "Celestial Resilience", desc: "Gain warlock level + CHA mod temp HP after any rest, and grant up to 5 allies half warlock level + CHA temp HP." },
        { lvl: 14, name: "Searing Vengeance", maxUses: 1, restType: "long", desc: "When making a death save, spring back with half max HP and deal 2d8 + CHA radiant + blind to enemies within 30 ft (1/LR)." }
      ]
    },
    "The Fathomless": {
      spells: { 1: ["Create or Destroy Water", "Thunderwave"], 3: ["Gust of Wind", "Silence"], 5: ["Lightning Bolt", "Sleet Storm"], 7: ["Control Water", "Summon Elemental"], 9: ["Bigby's Hand", "Cone of Cold"] },
      features: [
        { lvl: 1, name: "Tentacle of the Deeps", desc: "Bonus action: summon a 10-ft spectral tentacle for 1 min (1d8 cold + -10 ft speed; 2d8 at 10th; PB/LR)." },
        { lvl: 1, name: "Gift of the Sea", desc: "Gain a 40-ft swimming speed and breathe underwater." },
        { lvl: 6, name: "Oceanic Soul", desc: "Gain resistance to cold damage and understand/communicate telepathically with submerged creatures within 30 ft." },
        { lvl: 6, name: "Guardian Coil", desc: "Reaction when you or a creature within 10 ft of your Tentacle of the Deeps takes damage: reduce damage by 1d8 (2d8 at 10th level)." },
        { lvl: 10, name: "Grasping Tentacles", maxUses: 1, restType: "long", desc: "Learn Evard's Black Tentacles; cast once per long rest without a slot, gaining warlock level temp HP and unbreakable concentration." },
        { lvl: 14, name: "Fathomless Plunge", maxUses: 1, restType: "short", desc: "Action: teleport yourself and up to 5 willing creatures up to 1 mile to a known body of water (1/SR)." }
      ]
    },
    "The Fiend": {
      spells: { 1: ["Burning Hands", "Command"], 3: ["Blindness/Deafness", "Scorching Ray"], 5: ["Fireball", "Stinking Cloud"], 7: ["Fire Shield", "Wall of Fire"], 9: ["Flame Strike", "Hallow"] },
      features: [
        { lvl: 1, name: "Dark One's Blessing", desc: "When you reduce a hostile creature to 0 HP, gain temporary HP equal to CHA mod + warlock level." },
        { lvl: 6, name: "Dark One's Own Luck", maxUses: 1, restType: "short", desc: "Add 1d10 to an ability check or saving throw once per short or long rest." },
        { lvl: 10, name: "Fiendish Resilience", desc: "Choose one damage type after each rest to gain resistance against (non-magical/non-silvered)." },
        { lvl: 14, name: "Hurl Through Hell", maxUses: 1, restType: "long", desc: "On a hit, banish target through the lower planes until your next turn; non-fiends take 10d10 psychic damage (1/LR)." }
      ]
    },
    "The Genie": {
      spells: { 1: ["Burning Hands", "Fog Cloud", "Sanctuary", "Detect Evil and Good"], 3: ["Phantasmal Force", "Misty Step", "Scorching Ray"], 5: ["Create Food and Water", "Fireball", "Sleet Storm"], 7: ["Phantasmal Killer", "Fire Shield", "Greater Invisibility"], 9: ["Creation", "Cone of Cold", "Wall of Stone"] },
      features: [
        { lvl: 1, name: "Genie's Vessel", desc: "Tiny vessel acts as spellcasting focus, extradimensional respite (PB hours), and adds PB elemental damage once per turn (Dao/Djinni/Efreeti/Marid)." },
        { lvl: 6, name: "Elemental Gift", desc: "Gain resistance to your patron's element; bonus action for 10-min 30-ft hover flight (PB/LR)." },
        { lvl: 10, name: "Sanctuary Vessel", desc: "Bring up to 5 willing creatures into your vessel; 10 minutes inside grants a full Short Rest." },
        { lvl: 14, name: "Limited Wish", maxUses: 1, restType: "long", desc: "Action: replicate any 6th-level or lower spell with a 1-action casting time (recharges in 1d4 long rests)." }
      ]
    },
    "The Great Old One": {
      spells: { 1: ["Dissonant Whispers", "Tasha's Hideous Laughter"], 3: ["Detect Thoughts", "Phantasmal Force"], 5: ["Clairvoyance", "Sending"], 7: ["Dominate Beast", "Evard's Black Tentacles"], 9: ["Dominate Person", "Telekinesis"] },
      features: [
        { lvl: 1, name: "Awakened Mind", desc: "Telepathically speak to any creature you can see within 30 ft." },
        { lvl: 6, name: "Entropic Ward", maxUses: 1, restType: "short", desc: "Reaction: impose disadvantage on an attack against you; if it misses, gain advantage on your next attack vs that foe (1/SR)." },
        { lvl: 10, name: "Thought Shield", desc: "Your thoughts cannot be read; gain psychic resistance and reflect psychic damage back at the attacker." },
        { lvl: 14, name: "Create Thrall", desc: "Action: touch an incapacitated humanoid to charm it indefinitely with unlimited-range telepathy." }
      ]
    },
    "The Hexblade": {
      spells: { 1: ["Shield", "Wrathful Smite"], 3: ["Blur", "Branding Smite"], 5: ["Blink", "Elemental Weapon"], 7: ["Phantasmal Killer", "Staggering Smite"], 9: ["Banishing Smite", "Cone of Cold"] },
      features: [
        { lvl: 1, name: "Hexblade's Curse", maxUses: 1, restType: "short", desc: "Bonus action: curse a target within 30 ft for 1 min (+PB damage, crit on 19-20, heal warlock level + CHA on kill; 1/SR)." },
        { lvl: 1, name: "Hex Warrior", desc: "Gain medium armor, shields, martial weapons, and use CHA for attack and damage with one non-two-handed weapon (or Pact weapon)." },
        { lvl: 6, name: "Accursed Specter", maxUses: 1, restType: "long", desc: "Raise a slain humanoid's spirit as a loyal specter until your next long rest (1/LR)." },
        { lvl: 10, name: "Armor of Hexes", desc: "Reaction: roll a d6 when your cursed target hits you; on 4+, the attack misses." },
        { lvl: 14, name: "Master of Hexes", desc: "Transfer Hexblade's Curse to a new creature within 30 ft when the cursed target dies." }
      ]
    },
    "The Undead": {
      spells: { 1: ["Bane", "False Life"], 3: ["Blindness/Deafness", "Phantasmal Force"], 5: ["Phantom Steed", "Speak with Dead"], 7: ["Death Ward", "Greater Invisibility"], 9: ["Antilife Shell", "Cloudkill"] },
      features: [
        { lvl: 1, name: "Form of Dread", desc: "Bonus action: for 1 min gain 1d10 + warlock level temp HP, immunity to frightened, and force a WIS save vs frightened once/turn on hit (PB/LR)." },
        { lvl: 6, name: "Grave Touched", desc: "No need to eat/drink/breathe; convert attack damage to necrotic and roll one extra damage die while in Form of Dread." },
        { lvl: 10, name: "Necrotic Husk", maxUses: 1, restType: "long", desc: "Gain necrotic resistance (immunity in Form of Dread); when dropping to 0 HP, explode for 2d10 + warlock level necrotic and stay at 1 HP." },
        { lvl: 14, name: "Spirit Projection", maxUses: 1, restType: "long", desc: "Action: project your spirit for 1 hr with flight, resistance to B/P/S, and necrotic/conjuration healing." }
      ]
    },
    "The Undying": {
      spells: { 1: ["False Life", "Ray of Sickness"], 3: ["Blindness/Deafness", "Silence"], 5: ["Feign Death", "Speak with Dead"], 7: ["Aura of Life", "Death Ward"], 9: ["Contagion", "Legend Lore"] },
      features: [
        { lvl: 1, name: "Among the Dead", desc: "Learn Spare the Dying; advantage on saves vs disease, and undead must pass a WIS save to target you." },
        { lvl: 6, name: "Defy Death", maxUses: 1, restType: "long", desc: "Regain 1d8 + CON mod HP when you succeed on a death save or stabilize a creature with Spare the Dying (1/LR)." },
        { lvl: 10, name: "Undying Nature", desc: "Hold breath indefinitely, no need for food/water/sleep, and age at 1/10th normal rate." },
        { lvl: 14, name: "Indestructible Life", maxUses: 1, restType: "short", desc: "Bonus action: regain 1d8 + warlock level HP and reattach severed limbs (1/SR)." }
      ]
    }
  },

  Wizard: {
    Bladesinging: {
      features: [
        { lvl: 2, name: "Training in War and Song", desc: "Gain light armor, one one-handed melee weapon, and Performance proficiency." },
        { lvl: 2, name: "Bladesong", desc: "Bonus action: for 1 min gain +INT mod to AC and Concentration saves, +10 ft speed, and adv on Acrobatics (PB/LR)." },
        { lvl: 6, name: "Extra Attack (Bladesinger)", desc: "Attack twice when taking the Attack action, and replace one of those attacks with a cantrip." },
        { lvl: 10, name: "Song of Defense", desc: "Reaction while Bladesong is active: expend a spell slot to reduce incoming damage by 5 x slot level." },
        { lvl: 14, name: "Song of Victory", desc: "Add your Intelligence modifier to melee weapon damage rolls while Bladesong is active." }
      ]
    },
    "Chronurgy Magic": {
      features: [
        { lvl: 2, name: "Chronal Shift", maxUses: 2, restType: "long", desc: "Reaction: force a creature within 30 ft to reroll an attack, ability check, or saving throw (2/LR)." },
        { lvl: 2, name: "Temporal Awareness", desc: "Add your Intelligence modifier to initiative rolls." },
        { lvl: 6, name: "Momentary Stasis", desc: "Action: incapacitate a Large or smaller creature within 60 ft until end of your next turn on a failed CON save (INT mod/LR)." },
        { lvl: 10, name: "Arcane Abeyance", maxUses: 1, restType: "short", desc: "Freeze a 4th-level or lower spell into a bead for 1 hour so anyone can release it as an action (1/SR)." },
        { lvl: 14, name: "Convergent Future", desc: "Reaction: decide whether an attack, check, or save within 60 ft succeeds or fails by taking 1 level of exhaustion." }
      ]
    },
    "Graviturgy Magic": {
      features: [
        { lvl: 2, name: "Adjust Density", desc: "Action (concentration, 1 min): halve (fast, light, STR disadv) or double (slow, heavy, STR adv) a creature or object's weight." },
        { lvl: 6, name: "Gravity Well", desc: "When you cast a spell on a creature, move it 5 ft to an unoccupied space if it is willing, hit, or fails its save." },
        { lvl: 10, name: "Violent Attraction", desc: "Reaction: add +1d10 damage to an ally's weapon hit or +2d10 to fall damage (INT mod/LR)." },
        { lvl: 14, name: "Event Horizon", maxUses: 1, restType: "long", desc: "Action (concentration, 1 min): 30-ft aura deals 2d10 force damage and reduces hostile speed to 0 on failed STR save (1/LR or 3rd+ slot)." }
      ]
    },
    "Order of Scribes": {
      features: [
        { lvl: 2, name: "Wizardly Quill", desc: "Bonus Action: conjure a tiny quill that needs no ink, writes fast (2 min per spell level to copy spells), and erases writing within 5 ft." },
        { lvl: 2, name: "Awakened Spellbook", maxUses: 1, restType: "long", desc: "Use spellbook as arcane focus, swap a leveled wizard spell's damage type to another spell of the same level in your book, and cast 1 ritual spell at its normal casting time 1/Long Rest." },
        { lvl: 6, name: "Manifest Mind", maxUses: 1, restType: "long", desc: "Bonus action: summon a spectral mind within 60 ft and cast PB spells/LR from its space." },
        { lvl: 10, name: "Master Scrivener", desc: "Create a free 1st- or 2nd-level spell scroll (upcast by +1 level) after every long rest." },
        { lvl: 14, name: "One with the Word", maxUses: 1, restType: "long", desc: "Gain adv on Arcana; reaction to dismiss Manifest Mind and negate all damage from one source (temporarily erasing 3d6 spell levels)." }
      ]
    },
    "School of Abjuration": {
      features: [
        { lvl: 2, name: "Abjuration Savant", desc: "Halve the gold and time required to copy an Abjuration spell into your spellbook." },
        { lvl: 2, name: "Arcane Ward", desc: "Create a protective ward with HP equal to 2 x Wizard level + INT modifier whenever casting a 1st+ level Abjuration spell; regain 2 x spell level HP when casting Abjuration spells." },
        { lvl: 6, name: "Projected Ward", desc: "Reaction: absorb damage dealt to a creature within 30 ft using your Arcane Ward." },
        { lvl: 10, name: "Improved Abjuration", desc: "Add your Proficiency Bonus to ability checks made for abjuration spells such as Counterspell and Dispel Magic." },
        { lvl: 14, name: "Spell Resistance", desc: "Gain advantage on saving throws against spells and resistance against the damage of spells." }
      ]
    },
    "School of Conjuration": {
      features: [
        { lvl: 2, name: "Conjuration Savant", desc: "Halve the gold and time required to copy a Conjuration spell into your spellbook." },
        { lvl: 2, name: "Minor Conjuration", desc: "Action: conjure a small inanimate object (max 3 ft on a side, 10 lbs) in an unoccupied space within 10 ft for 1 hour (vanishes if damaged or dealing damage)." },
        { lvl: 6, name: "Benign Transposition", maxUses: 1, restType: "long", desc: "Action: teleport 30 ft or swap places with a willing ally within 30 ft (recharges when casting a 1st+ conjuration spell)." },
        { lvl: 10, name: "Focused Conjuration", desc: "Damage cannot break your concentration on a conjuration spell." },
        { lvl: 14, name: "Durable Summons", desc: "Creatures you summon or create with a conjuration spell gain 30 temporary HP." }
      ]
    },
    "School of Divination": {
      features: [
        { lvl: 2, name: "Divination Savant", desc: "Halve the gold and time required to copy a Divination spell into your spellbook." },
        { lvl: 2, name: "Portent", maxUses: 2, restType: "long", desc: "After finishing a Long Rest, roll two d20s (three at 14th level) and record the numbers; replace any visible attack roll, saving throw, or ability check before rolling (1/turn)." },
        { lvl: 6, name: "Expert Divination", desc: "Casting a 2nd+ level divination spell restores one expended lower-level spell slot (max 5th)." },
        { lvl: 10, name: "The Third Eye", maxUses: 1, restType: "short", desc: "Action: gain 60-ft darkvision, ethereal sight, read any language, or see invisibility (1/SR)." },
        { lvl: 14, name: "Greater Portent", desc: "Roll three Portent d20s after each long rest instead of two." }
      ]
    },
    "School of Enchantment": {
      features: [
        { lvl: 2, name: "Enchantment Savant", desc: "Halve the gold and time required to copy an Enchantment spell into your spellbook." },
        { lvl: 2, name: "Hypnotic Gaze", desc: "Action: charm and incapacitate (speed 0) one creature within 5 ft on a failed WIS save until end of your next turn (maintain using subsequent Actions)." },
        { lvl: 6, name: "Instinctive Charm", desc: "Reaction: force an attacker within 30 ft to pass a WIS save or redirect its attack to the nearest other creature." },
        { lvl: 10, name: "Split Enchantment", desc: "Single-target enchantment spells of 1st level or higher can target a second creature." },
        { lvl: 14, name: "Alter Memories", desc: "Charmed targets stay unaware of your magic and you can erase up to 1 + CHA mod hours of memory." }
      ]
    },
    "School of Evocation": {
      features: [
        { lvl: 2, name: "Evocation Savant", desc: "Halve the gold and time required to copy an Evocation spell into your spellbook." },
        { lvl: 2, name: "Sculpt Spells", desc: "Protect 1 + spell level creatures inside your Evocation spell areas so they automatically succeed on their saves and take 0 damage." },
        { lvl: 6, name: "Potent Cantrip", desc: "Creatures that succeed on a saving throw against your cantrip still take half damage." },
        { lvl: 10, name: "Empowered Evocation", desc: "Add your Intelligence modifier to one damage roll of any wizard evocation spell." },
        { lvl: 14, name: "Overchannel", desc: "Deal maximum damage with a 1st- to 5th-level wizard spell (subsequent uses before a long rest deal necrotic recoil)." }
      ]
    },
    "School of Illusion": {
      features: [
        { lvl: 2, name: "Illusion Savant", desc: "Halve the gold and time required to copy an Illusion spell into your spellbook." },
        { lvl: 2, name: "Improved Minor Illusion", desc: "Learn the Minor Illusion cantrip (or another wizard cantrip if already known), and create both sound and an image with a single casting." },
        { lvl: 6, name: "Malleable Illusions", desc: "Action: change the nature of an ongoing illusion spell with a duration of 1 minute or longer." },
        { lvl: 10, name: "Illusory Self", maxUses: 1, restType: "short", desc: "Reaction: interpose an illusory duplicate so an attack against you automatically misses (1/SR)." },
        { lvl: 14, name: "Illusory Reality", desc: "Bonus action: make one inanimate, nonmagical object inside your illusion physically real for 1 minute." }
      ]
    },
    "School of Necromancy": {
      features: [
        { lvl: 2, name: "Necromancy Savant", desc: "Halve the gold and time required to copy a Necromancy spell into your spellbook." },
        { lvl: 2, name: "Grim Harvest", desc: "Once per turn when killing one or more creatures (not constructs/undead) with a 1st+ level spell, regain HP equal to 2 x spell level (3 x spell level if Necromancy)." },
        { lvl: 6, name: "Undead Thralls", desc: "Add Animate Dead to your spellbook; animate one extra corpse, and your undead gain +wizard level max HP and +PB weapon damage." },
        { lvl: 10, name: "Inured to Undeath", desc: "Gain necrotic resistance and your hit point maximum cannot be reduced." },
        { lvl: 14, name: "Command Undead", desc: "Action: force an undead within 60 ft to pass a CHA save or come under your control." }
      ]
    },
    "School of Transmutation": {
      features: [
        { lvl: 2, name: "Transmutation Savant", desc: "Halve the gold and time required to copy a Transmutation spell into your spellbook." },
        { lvl: 2, name: "Minor Alchemy", desc: "Perform a 10-minute alchemical transformation turning wood, stone, iron, copper, or silver into another of those materials (1 cubic ft per 10 min, concentration up to 1 hour)." },
        { lvl: 6, name: "Transmuter's Stone", desc: "Create a stone granting 60-ft darkvision, +10 ft speed, CON save proficiency, or elemental resistance." },
        { lvl: 10, name: "Shapechanger", maxUses: 1, restType: "short", desc: "Add Polymorph to your spellbook and cast it on yourself (CR 1 or lower) without a slot once/SR." },
        { lvl: 14, name: "Master Transmuter", desc: "Consume your Transmuter's Stone for Major Transformation, Panacea, Restore Life, or Restore Youth." }
      ]
    },
    "War Magic": {
      features: [
        { lvl: 2, name: "Arcane Deflection", desc: "Reaction when hit by an attack or failing a saving throw: gain +2 AC against that attack or +4 bonus to that saving throw (can only cast cantrips until the end of your next turn)." },
        { lvl: 2, name: "Tactical Wit", desc: "Add your Intelligence modifier to your Initiative rolls." },
        { lvl: 6, name: "Power Surge", desc: "Store surges via Counterspell/Dispel Magic to add half your wizard level force damage to a spell." },
        { lvl: 10, name: "Durable Magic", desc: "While concentrating on a spell, gain +2 bonus to AC and all saving throws." },
        { lvl: 14, name: "Deflecting Shroud", desc: "Arcane Deflection deals half your wizard level force damage to up to three creatures within 60 ft." }
      ]
    }
  },

  "Blood Hunter": {
    "Order of the Ghostslayer": {
      features: [
        { lvl: 3, name: "Rite of the Dawn", desc: "Gain radiant Crimson Rite (+1 extra Hemocraft die vs undead), radiant resistance, and bright light." },
        { lvl: 3, name: "Curse Specialist", desc: "Gain one extra Blood Maledict use and curse any creature even without blood." },
        { lvl: 7, name: "Ethereal Step (Ghostslayer)", desc: "Bonus action: move through creatures and objects until end of turn (1/SR)." },
        { lvl: 11, name: "Brand of Sundering", desc: "Branded creatures take an extra Crimson Rite die and cannot pass through creatures/objects." },
        { lvl: 15, name: "Blood Curse of the Exorcist", desc: "End charmed, frightened, or possessed on an ally and damage the source." }
      ]
    },
    "Order of the Lycan": {
      features: [
        { lvl: 3, name: "Heightened Senses", desc: "Advantage on WIS (Perception) checks that rely on hearing or smell." },
        { lvl: 3, name: "Hybrid Transformation", maxUses: 1, restType: "short", desc: "Bonus Action: transform for 1 hour (+1 AC, nonmagical B/P/S resistance, Predator Strikes unarmed attacks with DEX, +1 melee damage; 1/SR)." },
        { lvl: 7, name: "Stalker's Prowess", desc: "+10 ft speed, improved jump, and magical unarmed strikes in Hybrid form." },
        { lvl: 11, name: "Advanced Transformation", desc: "Use Hybrid Transformation twice/SR and regenerate 1 + CON mod HP per turn while below half HP." },
        { lvl: 15, name: "Brand of the Voracious", desc: "Advantage on attacks against your branded creature and adv on Bloodlust WIS saves." }
      ]
    },
    "Order of the Mutant": {
      features: [
        { lvl: 3, name: "Formulas", desc: "Learn 4 mutagen formulas (5 @7, 6 @11, 7 @15, 8 @18) and craft mutagens during a Short or Long Rest." },
        { lvl: 3, name: "Mutagencraft", maxUses: 1, restType: "short", desc: "Concoct 1 mutagen (2 @7, 3 @15) during a Short or Long Rest; Bonus Action to consume for potency gains with a corresponding side effect until your next rest." },
        { lvl: 7, name: "Strange Metabolism", maxUses: 1, restType: "long", desc: "Immune to poison damage/condition; bonus action to ignore one mutagen's side effect for 1 minute." },
        { lvl: 11, name: "Brand of Axiom", desc: "Branded creature reverts from illusions/invisibility and cannot shapechange." },
        { lvl: 15, name: "Blood Curse of Corrosion", desc: "Poison a target and deal ongoing necrotic damage on failed CON saves." }
      ]
    },
    "Order of the Profane Soul": {
      casterRole: "pact-third",
      spellAbility: "INT",
      spellListClass: "Warlock",
      features: [
        { lvl: 3, name: "Otherworldly Patron (Profane Soul)", desc: "Make a pact with an Otherworldly Patron (Archfey, Celestial, Fathomless, Fiend, Genie, Great Old One, Hexblade, Undead, or Undying) granting unique Rite Focus effects." },
        { lvl: 3, name: "Pact Magic (Profane Soul)", desc: "Cast Warlock spells using Pact Magic slots that recharge on a Short or Long Rest (uses Hemocraft ability)." },
        { lvl: 3, name: "Rite Focus", desc: "Use a Crimson Rite weapon as a spellcasting focus and gain a patron-specific rite bonus." },
        { lvl: 7, name: "Mystic Frenzy", desc: "When you cast a cantrip as an action, make one weapon attack as a bonus action." },
        { lvl: 11, name: "Brand of the Sapping Scar", desc: "Branded target has disadvantage on saving throws against your Warlock spells." },
        { lvl: 15, name: "Unsealed Arcana", maxUses: 1, restType: "long", desc: "Cast your patron's signature spell once per long rest without a slot." }
      ]
    }
  }
};

const DND_SUBCLASS_CATALOG = DND_SUBCLASS_CATALOG_2014;

function getSubclassCatalog(ruleset = "2014") {
  if (String(ruleset || "").trim() === "2024" && typeof window !== "undefined" && window.DND_SUBCLASS_CATALOG_2024) {
    return window.DND_SUBCLASS_CATALOG_2024;
  }
  return DND_SUBCLASS_CATALOG_2014;
}

function getSubclassesForClass(className, ruleset = "2014") {
  if (!className) return [];
  const catalog = getSubclassCatalog(ruleset);
  const key = Object.keys(catalog).find((c) => c.toLowerCase() === String(className).trim().toLowerCase());
  return key ? Object.keys(catalog[key]) : [];
}

function getSubclassDefinition(className, subclassName, ruleset = "2014") {
  if (!subclassName) return null;
  const subLower = String(subclassName).trim().toLowerCase();
  if (!subLower) return null;

  const catalog = getSubclassCatalog(ruleset);
  const classKeys = className
    ? [Object.keys(catalog).find((c) => c.toLowerCase() === String(className).trim().toLowerCase())].filter(Boolean)
    : Object.keys(catalog);

  for (const clsKey of classKeys) {
    const subs = catalog[clsKey];
    const keys = Object.keys(subs);
    const exactKey = keys.find((s) => s.toLowerCase() === subLower);
    const matchKey = exactKey || keys.find((s) => subLower.includes(s.toLowerCase()) || s.toLowerCase().includes(subLower));
    if (matchKey) return { className: clsKey, subclassName: matchKey, ruleset: String(ruleset || "2014"), ...subs[matchKey] };
  }
  return null;
}

function getSubclassFeaturesUpToLevel(className, subclassName, level = 20, ruleset = "2014") {
  const def = getSubclassDefinition(className, subclassName, ruleset);
  if (!def || !Array.isArray(def.features)) return [];
  const lvlNum = Math.min(20, Math.max(1, parseInt(level, 10) || 1));
  return def.features.filter((f) => f.lvl <= lvlNum);
}

function getSubclassFeaturesAtLevel(className, subclassName, level, ruleset = "2014") {
  const def = getSubclassDefinition(className, subclassName, ruleset);
  if (!def || !Array.isArray(def.features)) return [];
  const lvlNum = parseInt(level, 10) || 0;
  return def.features.filter((f) => f.lvl === lvlNum);
}

function getSubclassSpellsUpToLevel(className, subclassName, level = 20, ruleset = "2014") {
  const def = getSubclassDefinition(className, subclassName, ruleset);
  if (!def || !def.spells) return [];
  const lvlNum = Math.min(20, Math.max(1, parseInt(level, 10) || 1));
  const list = [];
  const seen = new Set();
  Object.entries(def.spells)
    .sort((a, b) => (parseInt(a[0], 10) || 1) - (parseInt(b[0], 10) || 1))
    .forEach(([unlockLvl, spellNames]) => {
      const req = parseInt(unlockLvl, 10) || 1;
      if (req <= lvlNum && Array.isArray(spellNames)) {
        spellNames.forEach((sp) => {
          const key = sp.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            list.push({ spell: sp, unlockLevel: req });
          }
        });
      }
    });
  return list;
}

function buildSubclassTraitEntries(ruleset = "all") {
  const entries = [];
  const editions = ruleset === "all" ? ["2014", "2024"] : [String(ruleset || "2014")];
  editions.forEach((ed) => {
    const catalog = getSubclassCatalog(ed);
    if (!catalog) return;
    Object.entries(catalog).forEach(([clsName, subs]) => {
      Object.entries(subs).forEach(([subName, def]) => {
        (def.features || []).forEach((f) => {
          entries.push({
            name: f.name,
            type: f.optional ? `${subName} Optional (Lvl ${f.lvl})` : `${subName} (Lvl ${f.lvl})`,
            classes: [clsName],
            subclass: subName,
            ruleset: ed,
            source: f.source || (ed === "2024" ? "PHB '24" : "PHB '14"),
            optional: Boolean(f.optional),
            replaces: f.replaces || "",
            level: f.lvl,
            maxUses: f.maxUses || 0,
            usesFormula: f.usesFormula || "",
            restType: f.restType || "long",
            desc: f.desc
          });
        });
      });
    });
  });
  return entries;
}
