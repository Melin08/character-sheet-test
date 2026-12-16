/* ==========================================================================
   ADVENTURER CODEX — D&D 5E 2024 RULESET DATA (PHB '24)
   Complete 2024 Classes (Lv 1-20), Weapon Masteries, Species, Backgrounds,
   Origin/General/Fighting Style/Epic Boon Feats, Class Options & 2024 Spells.
   ========================================================================== */

(function initCodex2024RulesetData(globalScope) {
  const sp24 = (name, lvl, schoolTag, classesTag, casting_time, range, components, duration, desc, opts = {}) => ({
    name,
    level: lvl,
    levelTag: lvl === 0 ? "Cantrip" : `Level ${lvl}`,
    schoolTag,
    classesTag,
    casting_time,
    range,
    components,
    duration,
    concentration: Boolean(opts.c || /^concentration/i.test(duration)),
    ritual: Boolean(opts.r),
    ruleset: "2024",
    source: opts.source || "PHB '24",
    desc
  });

  // Complete Lv 1-20 Class Progressions (all 12 official PHB '24 classes, zero bundled names)
  const DND_CLASS_FEATURES_2024 = {
    Barbarian: [
      { lvl: 1, name: "Rage", maxUses: 2, restType: "long", source: "PHB '24", desc: "Bonus Action (not wearing Heavy armor): enter Rage (2 @1, 3 @3, 4 @6, 5 @12, 6 @17; regain 1 expended use on Short Rest, all on Long Rest). Gain Resistance to Bludgeoning, Piercing, and Slashing damage, +2/+3/+4 Rage Damage on STR weapon/unarmed hits, and Advantage on STR checks and STR saves. Lasts 10 minutes; extend each turn by attacking, forcing a save, or spending a Bonus Action." },
      { lvl: 1, name: "Unarmored Defense (Barbarian)", source: "PHB '24", desc: "While not wearing any armor, your base Armor Class equals 10 + DEX modifier + CON modifier. You can use a Shield and still gain this benefit." },
      { lvl: 1, name: "Weapon Mastery (Barbarian)", source: "PHB '24", desc: "Your training lets you use the mastery properties of 2 kinds of Simple or Martial Melee weapons (3 @4, 4 @10); swap one after a Long Rest." },
      { lvl: 2, name: "Danger Sense", source: "PHB '24", desc: "Advantage on DEX saving throws unless you have the Incapacitated condition." },
      { lvl: 2, name: "Reckless Attack", source: "PHB '24", desc: "When you make your first attack roll on your turn, you can gain Advantage on attack rolls using Strength until the start of your next turn, but attack rolls against you have Advantage during that time." },
      { lvl: 3, name: "Barbarian Subclass", source: "PHB '24", desc: "Gain a Barbarian Subclass (Path of the Berserker, Wild Heart, World Tree, or Zealot) granting features at levels 3, 6, 10, and 14." },
      { lvl: 3, name: "Primal Knowledge", source: "PHB '24", desc: "Gain proficiency in one additional Barbarian skill. In addition, while your Rage is active, you can channel primal power to use Strength for Acrobatics, Intimidation, Perception, Stealth, or Survival checks." },
      { lvl: 5, name: "Extra Attack", source: "PHB '24", desc: "Attack twice instead of once whenever you take the Attack action on your turn." },
      { lvl: 5, name: "Fast Movement", source: "PHB '24", desc: "Your speed increases by 10 feet while you aren't wearing Heavy armor." },
      { lvl: 7, name: "Feral Instinct", source: "PHB '24", desc: "You have Advantage on Initiative rolls." },
      { lvl: 7, name: "Instinctive Pounce", source: "PHB '24", desc: "As part of the Bonus Action you take to enter your Rage, you can move up to half your Speed." },
      { lvl: 9, name: "Brutal Strike", source: "PHB '24", desc: "Once per turn, if you use Reckless Attack, you can forgo any Advantage on one STR-based attack roll to deal +1d10 damage (+2d10 @17) and apply Forceful Blow (push 15 ft & move half speed toward target) or Hamstring Blow (-15 ft speed until start of your next turn)." },
      { lvl: 11, name: "Relentless Rage", source: "PHB '24", desc: "If you drop to 0 HP while raging and don't die outright, pass a DC 10 CON save (+5 per use before Short/Long Rest) to instead regain HP equal to twice your Barbarian level." },
      { lvl: 13, name: "Improved Brutal Strike", source: "PHB '24", desc: "Brutal Strike gains Staggering Blow (disadvantage on next save & can't make Opportunity Attacks) and Sundering Blow (next attack against target gains +5 bonus)." },
      { lvl: 15, name: "Persistent Rage", source: "PHB '24", desc: "When you roll Initiative, you can regain all expended uses of Rage (1/Long Rest). Additionally, your Rage lasts 10 minutes without requiring extension unless knocked Unconscious or wearing Heavy armor." },
      { lvl: 17, name: "Improved Brutal Strike (17th Level)", source: "PHB '24", desc: "Brutal Strike extra damage increases to +2d10, and you can apply two different Brutal Strike effects on the same hit." },
      { lvl: 18, name: "Indomitable Might", source: "PHB '24", desc: "If your total for a Strength check or Strength saving throw is less than your Strength score, you can use that score in place of the total." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice for which you qualify (maximum 30 with Epic Boon +1 ASI)." },
      { lvl: 20, name: "Primal Champion", source: "PHB '24", desc: "Your Strength and Constitution scores increase by 4, to a maximum of 25." }
    ],
    Bard: [
      { lvl: 1, name: "Bardic Inspiration", maxUses: 1, usesFormula: "cha", restType: "long", source: "PHB '24", desc: "Bonus Action: grant one creature within 60 ft that can see or hear you an Inspiration die (d6 @1, d8 @5, d10 @10, d12 @15), lasting 1 hour. Within 1 hour, when it fails a d20 Test, it can roll the die and add it (turning failure into success). Uses equal CHA mod (min 1) per Long Rest (Short/Long Rest @5)." },
      { lvl: 1, name: "Spellcasting (Bard)", source: "PHB '24", desc: "Prepare Bard spells from your Bard list (Ritual Casting enabled without needing Ritual Caster) and cast using Charisma; musical instrument focus." },
      { lvl: 2, name: "Expertise (Bard)", source: "PHB '24", desc: "Gain Expertise (double Proficiency Bonus) in two skills you have proficiency in (choose two more at 9th level)." },
      { lvl: 2, name: "Jack of All Trades", source: "PHB '24", desc: "Add half your Proficiency Bonus (rounded down) to any ability check you make that uses a skill proficiency you lack and doesn't otherwise use your Proficiency Bonus (includes Initiative)." },
      { lvl: 3, name: "Bard Subclass", source: "PHB '24", desc: "Gain a Bard Subclass (College of Dance, Glamour, Lore, or Valor) granting subclass features at levels 3, 6, and 14." },
      { lvl: 5, name: "Font of Inspiration", source: "PHB '24", desc: "Regain all expended uses of Bardic Inspiration on a Short or Long Rest. In addition, you can expend a spell slot (no action) to regain one expended use of Bardic Inspiration." },
      { lvl: 7, name: "Countercharm", source: "PHB '24", desc: "Reaction: when you or a creature within 30 ft fails a saving throw against an effect applying the Charmed or Frightened condition, reroll the save with Advantage (once per turn)." },
      { lvl: 9, name: "Expertise (Bard 9th Level)", source: "PHB '24", desc: "Gain Expertise in two more of your skill proficiencies." },
      { lvl: 10, name: "Magical Secrets", source: "PHB '24", desc: "Whenever you reach a Bard level (including 10th) and increase your prepared spells or replace one, you can choose spells from the Bard, Cleric, Druid, or Wizard spell lists (counting as Bard spells)." },
      { lvl: 18, name: "Superior Inspiration", source: "PHB '24", desc: "When you roll Initiative and have fewer than 2 uses of Bardic Inspiration remaining, you regain uses until you have 2." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice." },
      { lvl: 20, name: "Words of Creation", source: "PHB '24", desc: "You always have Power Word Heal and Power Word Kill prepared. When you cast either spell, you can target a second creature with it if that creature is within 10 feet of the first target." }
    ],
    Cleric: [
      { lvl: 1, name: "Spellcasting (Cleric)", source: "PHB '24", desc: "Prepare Cleric spells daily after a Long Rest and cast using Wisdom (Ritual Casting and Holy Symbol focus)." },
      { lvl: 1, name: "Divine Order", source: "PHB '24", desc: "Choose Protector (Martial weapons + Heavy armor proficiency) or Thaumaturge (+1 extra Cleric cantrip and add WIS mod [min +1] to Intelligence [Arcana or Religion] checks)." },
      { lvl: 2, name: "Channel Divinity (Cleric)", maxUses: 2, restType: "long", source: "PHB '24", desc: "2 uses @2, 3 @6, 4 @18 (regain 1 use on Short Rest, all on Long Rest). Use Turn Undead (30 ft, WIS save -> Frightened + Incapacitated fleeing for 1 min) or Divine Spark (30 ft Action: heal 1d8+WIS mod [2d8 @7, 3d8 @13, 4d8 @18] or force CON save for radiant/necrotic damage)." },
      { lvl: 3, name: "Cleric Subclass", source: "PHB '24", desc: "Gain a Cleric Subclass (Life, Light, Trickery, or War Domain) granting always-prepared Domain Spells and features at levels 3, 6, and 17." },
      { lvl: 5, name: "Sear Undead", source: "PHB '24", desc: "Whenever you use Turn Undead, you can roll a number of d8s equal to your Wisdom modifier (min 1d8) and deal radiant damage equal to the total to each undead that fails its saving throw (without ending Turn Undead)." },
      { lvl: 7, name: "Blessed Strikes", source: "PHB '24", desc: "Choose Divine Strike (+1d8 radiant or necrotic damage once per turn on a weapon hit) or Potent Spellcasting (add WIS mod to damage dealt by any Cleric cantrip)." },
      { lvl: 10, name: "Divine Intervention", maxUses: 1, restType: "long", source: "PHB '24", desc: "Magic Action: call on your deity to immediately cast any Cleric spell of 5th level or lower (no Reaction spells) without expending a spell slot or needing costly material components (1/Long Rest)." },
      { lvl: 14, name: "Improved Blessed Strikes", source: "PHB '24", desc: "Divine Strike increases to +2d8; Potent Spellcasting also grants you or an ally within 60 ft Temp HP equal to twice your WIS mod when your cantrip deals damage." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice." },
      { lvl: 20, name: "Greater Divine Intervention", source: "PHB '24", desc: "When using Divine Intervention, you can choose Wish. If you do so, you can't use Divine Intervention again until you finish 2d4 Long Rests." }
    ],
    Druid: [
      { lvl: 1, name: "Spellcasting (Druid)", source: "PHB '24", desc: "Prepare Druid spells daily and cast using Wisdom (Ritual Casting and Druidic Focus)." },
      { lvl: 1, name: "Druidic", source: "PHB '24", desc: "You know Druidic and always have Speak with Animals prepared." },
      { lvl: 1, name: "Primal Order", source: "PHB '24", desc: "Choose Magician (+1 Druid cantrip and add WIS mod [min +1] to INT [Arcana/Nature] checks) or Warden (Medium armor and Martial weapon proficiency)." },
      { lvl: 2, name: "Wild Shape", maxUses: 2, restType: "long", source: "PHB '24", desc: "Bonus Action: assume a Known Beast Form (4 @2, 6 @4, 8 @8; max CR 1/4 @2, 1/2 @4, 1 @8; Fly speed @8). Gain Temporary HP equal to your Druid level; keep your own HP, INT/WIS/CHA, and ability to speak. Uses: 2 @2, 3 @6, 4 @17 (regain 1 on Short Rest, all on Long Rest)." },
      { lvl: 2, name: "Wild Companion", source: "PHB '24", desc: "Magic Action: expend a spell slot or Wild Shape use to cast Find Familiar without material components; the familiar is Fey and vanishes after a Long Rest." },
      { lvl: 3, name: "Druid Subclass", source: "PHB '24", desc: "Gain a Druid Subclass (Circle of the Land, Moon, Sea, or Stars) granting subclass features at levels 3, 6, 10, and 14." },
      { lvl: 5, name: "Wild Resurgence", source: "PHB '24", desc: "Once per turn, if you have no Wild Shape uses left, expend a spell slot to regain one use. In addition, 1/Long Rest convert a Wild Shape use into a 1st-level spell slot." },
      { lvl: 7, name: "Elemental Fury", source: "PHB '24", desc: "Choose Potent Spellcasting (+WIS mod to Druid cantrip damage) or Primal Strike (once/turn deal +1d8 cold, fire, lightning, or thunder damage on a weapon/Wild Shape beast attack)." },
      { lvl: 15, name: "Improved Elemental Fury", source: "PHB '24", desc: "Potent Spellcasting adds +30 ft range to Druid cantrips with range >=10 ft; Primal Strike damage increases to +2d8." },
      { lvl: 18, name: "Beast Spells", source: "PHB '24", desc: "While in Wild Shape, you can cast any of your Druid spells except spells with a Material component that has a cost or is consumed." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice." },
      { lvl: 20, name: "Archdruid", source: "PHB '24", desc: "Regain 1 Wild Shape use whenever you roll Initiative with 0 left; 1/Long Rest convert Wild Shape uses into spell slots totaling <= 5th level; age 10x slower." }
    ],
    Fighter: [
      { lvl: 1, name: "Fighting Style (Fighter)", source: "PHB '24", desc: "Gain a Fighting Style feat of your choice (swap when you gain a Fighter level)." },
      { lvl: 1, name: "Second Wind", maxUses: 2, restType: "long", source: "PHB '24", desc: "Bonus Action: regain 1d10 + Fighter level HP (2 uses @1, 3 @4, 4 @10; regain 1 on Short Rest, all on Long Rest)." },
      { lvl: 1, name: "Weapon Mastery (Fighter)", source: "PHB '24", desc: "Use the mastery properties of 3 kinds of Simple or Martial weapons (4 @4, 5 @10, 6 @16); swap one after a Long Rest." },
      { lvl: 2, name: "Action Surge", maxUses: 1, restType: "short", source: "PHB '24", desc: "On your turn, take one additional Action, EXCEPT the Magic action (1/SR @2, 2/SR @17, max 1/turn)." },
      { lvl: 2, name: "Tactical Mind", source: "PHB '24", desc: "When you fail an ability check, expend a Second Wind use to roll 1d10 and add it to the check; if it still fails, the Second Wind use isn't expended." },
      { lvl: 3, name: "Fighter Subclass", source: "PHB '24", desc: "Gain a Fighter Subclass (Battle Master, Champion, Eldritch Knight, or Psi Warrior) granting features at levels 3, 7, 10, 15, and 18." },
      { lvl: 5, name: "Extra Attack (Fighter)", source: "PHB '24", desc: "Attack twice whenever you take the Attack action on your turn." },
      { lvl: 5, name: "Tactical Shift", source: "PHB '24", desc: "Whenever you activate Second Wind with a Bonus Action, move up to half your Speed without provoking Opportunity Attacks." },
      { lvl: 9, name: "Indomitable", maxUses: 1, restType: "long", source: "PHB '24", desc: "If you fail a saving throw, reroll it and add a bonus equal to your Fighter level (1/LR @9, 2/LR @13, 3/LR @17)." },
      { lvl: 9, name: "Tactical Master", source: "PHB '24", desc: "When attacking with a weapon whose mastery property you can use, you can replace that property with Push, Sap, or Slow for that attack." },
      { lvl: 11, name: "Two Extra Attacks", source: "PHB '24", desc: "Attack three times whenever you take the Attack action on your turn." },
      { lvl: 13, name: "Studied Attacks", source: "PHB '24", desc: "If you make an attack roll against a creature and miss, you have Advantage on your next attack roll against that creature before the end of your next turn." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice." },
      { lvl: 20, name: "Three Extra Attacks", source: "PHB '24", desc: "Attack four times whenever you take the Attack action on your turn." }
    ],
    Monk: [
      { lvl: 1, name: "Martial Arts", source: "PHB '24", desc: "While unarmored and not using a shield (with Unarmed Strikes or Monk weapons: Simple Melee or Light Martial Melee): use DEX for attacks/damage AND Grapple/Shove DCs; roll 1d6 (1d8 @5, 1d10 @11, 1d12 @17) Martial Arts die; make 1 Unarmed Strike as a Bonus Action every turn without needing to Attack first." },
      { lvl: 1, name: "Unarmored Defense (Monk)", source: "PHB '24", desc: "While wearing no armor and not wielding a shield, your base Armor Class equals 10 + DEX modifier + WIS modifier." },
      { lvl: 2, name: "Monk's Focus", maxUses: 2, usesFormula: "lvl", restType: "short", source: "PHB '24", desc: "Focus Points equal Monk level (recharges on Short/Long Rest; Focus DC = 8 + PB + WIS mod). Includes Flurry of Blows (BA + 1 FP: 2 unarmed strikes, 3 @10), Patient Defense (BA: free Disengage; +1 FP: Disengage & Dodge), and Step of the Wind (BA: free Dash; +1 FP: Dash, Disengage & double jump)." },
      { lvl: 2, name: "Unarmored Movement", source: "PHB '24", desc: "Speed increases by +10 ft (+15 @6, +20 @10, +25 @14, +30 @18) while unarmored and without shield." },
      { lvl: 2, name: "Uncanny Metabolism", maxUses: 1, restType: "long", source: "PHB '24", desc: "When you roll Initiative, you can regain all expended Focus Points and heal HP equal to 1 roll of your Martial Arts die + your Monk level (1/Long Rest)." },
      { lvl: 3, name: "Deflect Attacks", source: "PHB '24", desc: "Reaction: when an attack hits you dealing Bludgeoning, Piercing, or Slashing damage, reduce damage by 1d10 + DEX mod + Monk level. If reduced to 0, spend 1 FP to force a creature within 5 ft (melee) or 60 ft (ranged) to pass a DEX save or take 2 x Martial Arts die + DEX mod damage of the same type." },
      { lvl: 3, name: "Monk Subclass", source: "PHB '24", desc: "Gain a Monk Subclass (Warrior of Mercy, Shadow, Elements, or the Open Hand) granting features at levels 3, 6, 11, and 17." },
      { lvl: 4, name: "Slow Fall", source: "PHB '24", desc: "Reaction: reduce any falling damage you take by 5 x Monk level." },
      { lvl: 5, name: "Extra Attack", source: "PHB '24", desc: "Attack twice whenever you take the Attack action on your turn." },
      { lvl: 5, name: "Stunning Strike", source: "PHB '24", desc: "Once per turn when hitting with a Monk weapon or Unarmed Strike, spend 1 FP to force a CON save (Focus DC): on a fail, target is Stunned until the start of your next turn; on a success, target's speed is halved and the next attack against it has Advantage." },
      { lvl: 6, name: "Empowered Strikes", source: "PHB '24", desc: "Your Unarmed Strikes can deal Force damage instead of their normal damage type." },
      { lvl: 7, name: "Evasion (Monk)", source: "PHB '24", desc: "Take 0 damage on passed DEX saves and half damage on failed DEX saves (requires not Incapacitated)." },
      { lvl: 9, name: "Acrobatic Movement", source: "PHB '24", desc: "While unarmored without a shield, move along vertical surfaces and across liquids on your turn without falling during movement." },
      { lvl: 10, name: "Heightened Focus", source: "PHB '24", desc: "Flurry of Blows makes 3 Unarmed Strikes; Patient Defense grants 2 rolls of Martial Arts die Temp HP; Step of the Wind lets you move 1 willing creature with you." },
      { lvl: 10, name: "Self-Restoration", source: "PHB '24", desc: "At the end of each of your turns, automatically remove Charmed, Frightened, or Poisoned from yourself (no action), and no longer need food/water." },
      { lvl: 13, name: "Deflect Energy", source: "PHB '24", desc: "Deflect Attacks now works against ANY damage type, not just Bludgeoning, Piercing, and Slashing." },
      { lvl: 14, name: "Disciplined Survivor", source: "PHB '24", desc: "Gain proficiency in ALL saving throws; spend 1 FP to reroll a failed save." },
      { lvl: 15, name: "Perfect Focus", source: "PHB '24", desc: "When you roll Initiative without using Uncanny Metabolism and have fewer than 4 Focus Points, regain Focus Points up to 4." },
      { lvl: 18, name: "Superior Defense", source: "PHB '24", desc: "At the start of your turn, spend 3 FP to gain Resistance to all damage except Force damage for 1 minute (ends only if Incapacitated)." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice." },
      { lvl: 20, name: "Body and Mind", source: "PHB '24", desc: "Your Dexterity and Wisdom scores increase by 4, to a maximum of 25." }
    ],
    Paladin: [
      { lvl: 1, name: "Lay on Hands", maxUses: 5, usesFormula: "lvl*5", restType: "long", source: "PHB '24", desc: "Bonus Action: restore HP from a healing pool equal to 5 x Paladin level (recharges on Long Rest), or spend 5 HP from the pool to remove the Poisoned condition." },
      { lvl: 1, name: "Spellcasting (Paladin)", source: "PHB '24", desc: "Cast prepared Paladin spells starting at 1st level using Charisma (half-caster rounded UP when determining slots)." },
      { lvl: 1, name: "Weapon Mastery (Paladin)", source: "PHB '24", desc: "Use the mastery properties of 2 kinds of weapons you have proficiency with; swap one after a Long Rest." },
      { lvl: 2, name: "Fighting Style (Paladin)", source: "PHB '24", desc: "Gain a Fighting Style feat (or Blessed Warrior: 2 Cleric cantrips)." },
      { lvl: 2, name: "Paladin's Smite", maxUses: 1, restType: "long", source: "PHB '24", desc: "You always have Divine Smite prepared, and you can cast it once per Long Rest without expending a spell slot (Note: Divine Smite is a 1st-level Bonus Action spell on hit)." },
      { lvl: 3, name: "Channel Divinity (Paladin)", maxUses: 2, restType: "long", source: "PHB '24", desc: "2 uses @3, 3 @11 (regain 1 on Short Rest, all on Long Rest). Includes Divine Sense (Bonus Action: detect celestials/fiends/undead within 60 ft for 10 min) and Subclass options." },
      { lvl: 3, name: "Paladin Subclass", source: "PHB '24", desc: "Swear an Oath (Devotion, Glory, the Ancients, or Vengeance) granting always-prepared Oath Spells and features at levels 3, 7, 15, and 20." },
      { lvl: 5, name: "Extra Attack", source: "PHB '24", desc: "Attack twice whenever you take the Attack action on your turn." },
      { lvl: 5, name: "Faithful Steed", maxUses: 1, restType: "long", source: "PHB '24", desc: "You always have Find Steed prepared and can cast it once per Long Rest without expending a spell slot." },
      { lvl: 6, name: "Aura of Protection", source: "PHB '24", desc: "You and allies within 10 ft gain a bonus to all saving throws equal to your CHA modifier (min +1) while you aren't Incapacitated." },
      { lvl: 9, name: "Abjure Foes", source: "PHB '24", desc: "Magic Action + 1 Channel Divinity: up to CHA mod (min 1) creatures within 60 ft make a WIS save or are Frightened for 1 minute (takes Action-only or Move-only per turn)." },
      { lvl: 10, name: "Aura of Courage", source: "PHB '24", desc: "You and allies in your Aura of Protection have immunity to the Frightened condition." },
      { lvl: 11, name: "Radiant Strikes", source: "PHB '24", desc: "Whenever you hit a target with a melee weapon or Unarmed Strike, the target takes an extra 1d8 radiant damage." },
      { lvl: 14, name: "Restoring Touch", source: "PHB '24", desc: "When using Lay on Hands, spend 5 HP per condition to remove Blinded, Charmed, Deafened, Frightened, Paralyzed, or Stunned." },
      { lvl: 18, name: "Aura Expansion", source: "PHB '24", desc: "Your Aura of Protection expands to a 30-foot emanation." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice." }
    ],
    Ranger: [
      { lvl: 1, name: "Spellcasting (Ranger)", source: "PHB '24", desc: "Cast prepared Ranger spells starting at 1st level using Wisdom (half-caster rounded UP when determining slots; Druidic Focus enabled)." },
      { lvl: 1, name: "Favored Enemy", maxUses: 2, restType: "long", source: "PHB '24", desc: "You always have Hunter's Mark prepared and can cast it without expending a spell slot 2 times/LR (@1), 3 (@5), 4 (@9), 5 (@13), 6 (@17)." },
      { lvl: 1, name: "Weapon Mastery (Ranger)", source: "PHB '24", desc: "Use the mastery properties of 2 kinds of weapons you have proficiency with; swap one after a Long Rest." },
      { lvl: 2, name: "Deft Explorer", source: "PHB '24", desc: "Gain Expertise in one skill you have proficiency in and learn 2 additional languages." },
      { lvl: 2, name: "Fighting Style (Ranger)", source: "PHB '24", desc: "Gain a Fighting Style feat (or Druidic Warrior: 2 Druid cantrips)." },
      { lvl: 3, name: "Ranger Subclass", source: "PHB '24", desc: "Gain a Ranger Subclass (Beast Master, Fey Wanderer, Gloom Stalker, or Hunter) granting features at levels 3, 7, 11, and 15." },
      { lvl: 5, name: "Extra Attack", source: "PHB '24", desc: "Attack twice whenever you take the Attack action on your turn." },
      { lvl: 6, name: "Roving", source: "PHB '24", desc: "Your Speed increases by 10 ft while you aren't wearing Heavy armor, and you gain a Climb Speed and Swim Speed equal to your Speed." },
      { lvl: 9, name: "Expertise (Ranger)", source: "PHB '24", desc: "Gain Expertise in two more of your skill proficiencies." },
      { lvl: 10, name: "Tireless", maxUses: 1, usesFormula: "wis", restType: "long", source: "PHB '24", desc: "Magic Action: gain 1d8 + WIS mod Temp HP (WIS mod uses/LR). Additionally, whenever you finish a Short Rest, reduce your Exhaustion level by 1." },
      { lvl: 13, name: "Relentless Hunter", source: "PHB '24", desc: "Taking damage can no longer break your Concentration on Hunter's Mark." },
      { lvl: 14, name: "Nature's Veil", maxUses: 1, usesFormula: "wis", restType: "long", source: "PHB '24", desc: "Bonus Action: gain the Invisible condition until the end of your next turn (WIS mod [min 1] uses per Long Rest)." },
      { lvl: 17, name: "Precise Hunter", source: "PHB '24", desc: "You have Advantage on attack rolls against the creature currently marked by your Hunter's Mark." },
      { lvl: 18, name: "Feral Senses", source: "PHB '24", desc: "You gain Blindsight with a range of 30 feet." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice." },
      { lvl: 20, name: "Foe Slayer", source: "PHB '24", desc: "The extra damage die of your Hunter's Mark becomes a d10 instead of a d6." }
    ],
    Rogue: [
      { lvl: 1, name: "Expertise (Rogue)", source: "PHB '24", desc: "Gain Expertise (double Proficiency Bonus) in two skills you are proficient in (choose two more at 6th level)." },
      { lvl: 1, name: "Sneak Attack", source: "PHB '24", desc: "Once per turn, deal +1d6 damage (scales up to 10d6 @19) with a Finesse or Ranged weapon when you have Advantage OR an ally is within 5 ft of target (target not Incapacitated) and you don't have Disadvantage." },
      { lvl: 1, name: "Thieves' Cant", source: "PHB '24", desc: "You know Thieves' Cant plus one other language of your choice." },
      { lvl: 1, name: "Weapon Mastery (Rogue)", source: "PHB '24", desc: "Use the mastery properties of 2 kinds of weapons you have proficiency with; swap one after a Long Rest." },
      { lvl: 2, name: "Cunning Action", source: "PHB '24", desc: "Bonus Action: take the Dash, Disengage, or Hide action." },
      { lvl: 3, name: "Rogue Subclass", source: "PHB '24", desc: "Gain a Rogue Subclass (Arcane Trickster, Assassin, Soulknife, or Thief) granting features at levels 3, 9, 13, and 17." },
      { lvl: 3, name: "Steady Aim", source: "PHB '24", desc: "Bonus Action: gain Advantage on your next attack roll on this turn (requires 0 movement before using it, and sets Speed to 0 until end of turn)." },
      { lvl: 5, name: "Cunning Strike", source: "PHB '24", desc: "When dealing Sneak Attack damage, forgo 1d6 to apply Poison (1d6, Poisoned 1 min CON save), Trip (1d6, DEX save Prone for Large or smaller), or Withdraw (1d6, move half speed without Opportunity Attacks)." },
      { lvl: 5, name: "Uncanny Dodge", source: "PHB '24", desc: "Reaction: halve an attack's damage against you from an attacker you can see." },
      { lvl: 6, name: "Expertise (Rogue 6th Level)", source: "PHB '24", desc: "Gain Expertise in two more of your skill proficiencies." },
      { lvl: 7, name: "Evasion (Rogue)", source: "PHB '24", desc: "Take 0 damage on passed DEX saves and half damage on failed DEX saves." },
      { lvl: 7, name: "Reliable Talent", source: "PHB '24", desc: "Treat any d20 roll of 9 or lower as a 10 for any ability check using a skill or tool proficiency." },
      { lvl: 11, name: "Improved Cunning Strike", source: "PHB '24", desc: "You can use up to two Cunning Strike effects for a single Sneak Attack, paying the d6 cost for each." },
      { lvl: 14, name: "Devious Strikes", source: "PHB '24", desc: "Unlock Daze (2d6, CON save Action-only/Move-only), Knock Out (6d6, CON save Unconscious 1 min), and Obscure (3d6, DEX save Blinded until end of next turn)." },
      { lvl: 15, name: "Slippery Mind", source: "PHB '24", desc: "Gain proficiency in both Wisdom AND Charisma saving throws." },
      { lvl: 18, name: "Elusive", source: "PHB '24", desc: "No attack roll can have Advantage against you unless you are Incapacitated." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice." },
      { lvl: 20, name: "Stroke of Luck", maxUses: 1, restType: "short", source: "PHB '24", desc: "Once per Short or Long Rest, turn any failed d20 Test (attack roll, ability check, OR saving throw) into a 20 on the die." }
    ],
    Sorcerer: [
      { lvl: 1, name: "Spellcasting (Sorcerer)", source: "PHB '24", desc: "Cast prepared Sorcerer spells using Charisma (Arcane Focus enabled)." },
      { lvl: 1, name: "Innate Sorcery", maxUses: 2, restType: "long", source: "PHB '24", desc: "Bonus Action (2 uses/LR): unleash inner magic for 1 minute, increasing your Sorcerer spell save DC by +1 and granting Advantage on attack rolls of Sorcerer spells you cast." },
      { lvl: 2, name: "Font of Magic", maxUses: 2, usesFormula: "lvl", restType: "long", source: "PHB '24", desc: "Sorcery Points equal Sorcerer level (recharges on Long Rest). Convert between spell slots and Sorcery Points (1st=2, 2nd=3, 3rd=5, 4th=6, 5th=7)." },
      { lvl: 2, name: "Metamagic", source: "PHB '24", desc: "Choose 2 Metamagic options at 2nd level (2 more @10, 2 more @17; swap 1 per Sorcerer level gained)." },
      { lvl: 3, name: "Sorcerer Subclass", source: "PHB '24", desc: "Gain a Sorcerer Subclass (Aberrant, Clockwork, Draconic, or Wild Magic Sorcery) granting always-prepared spells and features at levels 3, 6, 14, and 18." },
      { lvl: 5, name: "Sorcerous Restoration", maxUses: 1, restType: "long", source: "PHB '24", desc: "When you finish a Short Rest, regain expended Sorcery Points up to half your Sorcerer level rounded down (1/Long Rest)." },
      { lvl: 7, name: "Sorcery Incarnate", source: "PHB '24", desc: "If out of Innate Sorcery uses, spend 2 Sorcery Points as a Bonus Action to activate it. While active, you can apply up to two Metamagic options on each spell." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice." },
      { lvl: 20, name: "Arcane Apotheosis", source: "PHB '24", desc: "While Innate Sorcery is active, you can use one Metamagic option on each of your turns without spending Sorcery Points." }
    ],
    Warlock: [
      { lvl: 1, name: "Eldritch Invocations", source: "PHB '24", desc: "Learn 1 Invocation at 1st level (3 @2, up to 10 @18). Pact of the Blade, Pact of the Chain, and Pact of the Tome are Level 1 Eldritch Invocations!" },
      { lvl: 1, name: "Pact Magic", source: "PHB '24", desc: "Cast prepared Warlock spells using Charisma via Pact Slots (1st–5th level) that all recharge on a Short or Long Rest." },
      { lvl: 2, name: "Magical Cunning", maxUses: 1, restType: "long", source: "PHB '24", desc: "Perform an esoteric 1-minute rite to regain expended Pact Magic slots equal to half your maximum (rounded up) once per Long Rest." },
      { lvl: 3, name: "Warlock Subclass", source: "PHB '24", desc: "Gain a Warlock Subclass (Archfey, Celestial, Fiend, or Great Old One Patron) granting always-prepared Patron Spells and features at levels 3, 6, 10, and 14." },
      { lvl: 9, name: "Contact Patron", maxUses: 1, restType: "long", source: "PHB '24", desc: "You always have Contact Other Plane prepared and can cast it once per Long Rest without a slot to contact your patron (automatically succeeding on the save)." },
      { lvl: 11, name: "Mystic Arcanum (6th Level)", maxUses: 1, restType: "long", source: "PHB '24", desc: "Choose one 6th-level Warlock spell and cast it once per Long Rest without a spell slot (7th @13, 8th @15, 9th @17)." },
      { lvl: 13, name: "Mystic Arcanum (7th Level)", maxUses: 1, restType: "long", source: "PHB '24", desc: "Choose one 7th-level Warlock spell and cast it once per Long Rest without a spell slot." },
      { lvl: 15, name: "Mystic Arcanum (8th Level)", maxUses: 1, restType: "long", source: "PHB '24", desc: "Choose one 8th-level Warlock spell and cast it once per Long Rest without a spell slot." },
      { lvl: 17, name: "Mystic Arcanum (9th Level)", maxUses: 1, restType: "long", source: "PHB '24", desc: "Choose one 9th-level Warlock spell and cast it once per Long Rest without a spell slot." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice." },
      { lvl: 20, name: "Eldritch Master", maxUses: 1, restType: "long", source: "PHB '24", desc: "When you use Magical Cunning, regain ALL expended Pact Magic spell slots instead of half." }
    ],
    Wizard: [
      { lvl: 1, name: "Spellcasting (Wizard)", source: "PHB '24", desc: "Maintain a Spellbook (6 1st-level spells + 2 per Wizard level) and prepare/cast Wizard spells using Intelligence." },
      { lvl: 1, name: "Ritual Adept", source: "PHB '24", desc: "Cast any spell as a Ritual if it has the Ritual tag and is in your Spellbook (doesn't need to be prepared, adds 10 min, no slot spent)." },
      { lvl: 1, name: "Arcane Recovery", maxUses: 1, restType: "long", source: "PHB '24", desc: "Once per Long Rest after a Short Rest, recover expended spell slots with total combined levels <= half Wizard level rounded up (max 5th level)." },
      { lvl: 2, name: "Scholar", source: "PHB '24", desc: "Choose one skill in which you have proficiency from Arcana, History, Investigation, Medicine, Nature, or Religion; gain Expertise in that skill." },
      { lvl: 3, name: "Wizard Subclass", source: "PHB '24", desc: "Gain a Wizard Subclass (Abjurer, Diviner, Evoker, or Illusionist) granting features at levels 3, 6, 10, and 14." },
      { lvl: 5, name: "Memorize Spell", source: "PHB '24", desc: "Whenever you finish a Short Rest, study your Spellbook to replace one spell you have prepared for Wizard with another level 1+ spell in your Spellbook." },
      { lvl: 18, name: "Spell Mastery", source: "PHB '24", desc: "Choose one 1st-level and one 2nd-level Wizard spell in your Spellbook (1 Action casting time) that remain always prepared and cast at will at lowest level." },
      { lvl: 19, name: "Epic Boon", source: "PHB '24", desc: "Gain an Epic Boon feat (or another feat) of your choice." },
      { lvl: 20, name: "Signature Spells", maxUses: 2, restType: "short", source: "PHB '24", desc: "Choose two 3rd-level Wizard spells in your Spellbook; they are always prepared and each can be cast once per Short or Long Rest at 3rd level without a slot." }
    ]
  };

  // All 8 Official 2024 Weapon Mastery Properties
  const DND_WEAPON_MASTERIES_2024 = {
    Cleave: {
      name: "Cleave",
      source: "PHB '24",
      weapons: "Greataxe, Halberd",
      desc: "If you hit a creature with a melee attack roll using this weapon, you can make a melee attack roll with the weapon against a second creature within 5 feet of the first that is also within your reach. On a hit, the second creature takes the weapon's damage, without adding your ability modifier unless negative (once per turn)."
    },
    Graze: {
      name: "Graze",
      source: "PHB '24",
      weapons: "Glaive, Greatsword",
      desc: "If your attack roll with this weapon misses a creature, you can deal damage to that creature equal to the ability modifier you used to make the attack roll. This damage is the same type dealt by the weapon, and can only be increased by increasing the ability modifier."
    },
    Nick: {
      name: "Nick",
      source: "PHB '24",
      weapons: "Dagger, Light Hammer, Scimitar, Sickle",
      desc: "When you make the extra attack of the Light property, you can make it as part of the Attack action instead of as a Bonus Action. You can make this extra attack only once per turn."
    },
    Push: {
      name: "Push",
      source: "PHB '24",
      weapons: "Greatclub, Heavy Crossbow, Pike, Warhammer",
      desc: "If you hit a creature with this weapon, you can push the creature up to 10 feet straight away from yourself if it is Large or smaller."
    },
    Sap: {
      name: "Sap",
      source: "PHB '24",
      weapons: "Flail, Longsword, Mace, Morningstar, Spear, War Pick",
      desc: "If you hit a creature with this weapon, that creature has Disadvantage on its next attack roll before the start of your next turn."
    },
    Slow: {
      name: "Slow",
      source: "PHB '24",
      weapons: "Club, Javelin, Light Crossbow, Longbow, Musket, Sling, Whip",
      desc: "If you hit a creature with this weapon and deal damage to it, you can reduce its Speed by 10 feet until the start of your next turn (cannot reduce below -10 ft across multiple Slow hits)."
    },
    Topple: {
      name: "Topple",
      source: "PHB '24",
      weapons: "Battleaxe, Lance, Maul, Quarterstaff, Trident",
      desc: "If you hit a creature with this weapon, you can force it to make a Constitution saving throw (DC 8 + ability modifier used + Proficiency Bonus). On a failed save, the creature has the Prone condition."
    },
    Vex: {
      name: "Vex",
      source: "PHB '24",
      weapons: "Blowgun, Dart, Hand Crossbow, Pistol, Rapier, Shortbow, Shortsword",
      desc: "If you hit a creature with this weapon and deal damage to it, you have Advantage on your next attack roll against that creature before the end of your next turn."
    }
  };

  const DND_WEAPON_MASTERY_MAP_2024 = {
    Club: "Slow", Dagger: "Nick", Greatclub: "Push", Handaxe: "Vex", Javelin: "Slow",
    "Light Hammer": "Nick", Mace: "Sap", Quarterstaff: "Topple", Sickle: "Nick", Spear: "Sap",
    Dart: "Vex", "Light Crossbow": "Slow", Shortbow: "Vex", Sling: "Slow",
    Battleaxe: "Topple", Flail: "Sap", Glaive: "Graze", Greataxe: "Cleave", Greatsword: "Graze",
    Halberd: "Cleave", Lance: "Topple", Longsword: "Sap", Maul: "Topple", Morningstar: "Sap",
    Pike: "Push", Rapier: "Vex", Scimitar: "Nick", Shortsword: "Vex", Trident: "Topple",
    "War Pick": "Sap", Warhammer: "Push", Whip: "Slow",
    Blowgun: "Vex", "Hand Crossbow": "Vex", "Heavy Crossbow": "Push", Longbow: "Slow",
    Pistol: "Vex", Musket: "Slow"
  };
  // All 48 Official 2024 PHB Subclasses (4 per PHB Class, all Lv 3 unlock, zero bundled names)
  const DND_SUBCLASS_CATALOG_2024 = {
    Barbarian: {
      "Path of the Berserker": {
        features: [
          { lvl: 3, name: "Frenzy", source: "PHB '24", desc: "If you use Reckless Attack while your Rage is active, you deal extra damage to the first target you hit on your turn with a Strength-based attack: roll d6s equal to your Rage Damage bonus (+2d6 @3, +3d6 @9, +4d6 @16)." },
          { lvl: 6, name: "Mindless Rage", source: "PHB '24", desc: "You have Immunity to the Charmed and Frightened conditions while your Rage is active (suspending any active Charmed/Frightened effects when entering Rage)." },
          { lvl: 10, name: "Retaliation", source: "PHB '24", desc: "Reaction: when you take damage from a creature within 5 ft of you, make one melee attack with a weapon or Unarmed Strike against that creature." },
          { lvl: 14, name: "Intimidating Presence", maxUses: 1, restType: "long", source: "PHB '24", desc: "Bonus Action: force each creature of your choice in a 30-ft Emanation to make a WIS save (DC 8 + PB + STR mod) or have the Frightened condition for 1 minute (1/Long Rest or expend 1 Rage use)." }
        ]
      },
      "Path of the Wild Heart": {
        features: [
          { lvl: 3, name: "Animal Speaker", source: "PHB '24", desc: "You can cast Beast Sense and Speak with Animals as Rituals using Wisdom as your spellcasting ability." },
          { lvl: 3, name: "Rage of the Wilds", source: "PHB '24", desc: "When entering Rage, choose Bear (Resistance to all damage except Force, Necrotic, Psychic, and Radiant), Eagle (Disengage + Dash as part of Rage BA and BA every turn), or Wolf (allies have Advantage on melee attacks vs enemies within 5 ft of you)." },
          { lvl: 6, name: "Aspect of the Wilds", source: "PHB '24", desc: "Gain proficiency in one skill (or Expertise if already proficient) and choose Owl (60 ft Darkvision/+60 ft), Panther (Climb Speed equal to Speed), or Salmon (Swim Speed equal to Speed), changeable after a Long Rest." },
          { lvl: 10, name: "Nature Speaker", source: "PHB '24", desc: "You can cast Commune with Nature as a Ritual (Wisdom)." },
          { lvl: 14, name: "Power of the Wilds", source: "PHB '24", desc: "When entering Rage, choose Falcon (Fly Speed equal to Speed while unarmored), Lion (enemies within 5 ft have Disadvantage on attacks vs allies), or Ram (Large or smaller creature hit by melee attack is knocked Prone)." }
        ]
      },
      "Path of the World Tree": {
        features: [
          { lvl: 3, name: "Vitality of the Tree", source: "PHB '24", desc: "When entering Rage, gain Temp HP equal to your Barbarian level. While raging, at the start of each of your turns grant Temp HP (d6s equal to Rage Damage bonus) to another creature within 10 ft." },
          { lvl: 6, name: "Branches of the Tree", source: "PHB '24", desc: "While raging, whenever a creature starts its turn within 30 ft, Reaction to force a STR save (DC 8 + PB + CON mod) or teleport it within 5 ft of you and reduce its Speed to 0 until end of current turn." },
          { lvl: 10, name: "Battering Roots", source: "PHB '24", desc: "While wielding any Heavy or Versatile melee weapon, its Reach increases by +10 ft and you can apply Push or Topple mastery on hits alongside any existing mastery." },
          { lvl: 14, name: "Travel Along the Tree", source: "PHB '24", desc: "Bonus Action while raging: teleport up to 60 ft (and bring up to 6 willing creatures within 10 ft for a 150-ft group teleport once per Rage)." }
        ]
      },
      "Path of the Zealot": {
        features: [
          { lvl: 3, name: "Divine Fury", source: "PHB '24", desc: "While raging, once per turn on a hit deal extra Necrotic or Radiant damage equal to 1d6 + half your Barbarian level rounded down." },
          { lvl: 3, name: "Warrior of the Gods", maxUses: 4, restType: "long", source: "PHB '24", desc: "Pool of 4 d12s (5 @6, 6 @12, 7 @17): Bonus Action to roll any number of dice from the pool and regain that many HP (Long Rest)." },
          { lvl: 6, name: "Fanatical Focus", source: "PHB '24", desc: "Once per active Rage, if you fail a saving throw you can reroll it with a bonus equal to your Rage Damage bonus." },
          { lvl: 10, name: "Zealous Presence", maxUses: 1, restType: "long", desc: "Bonus Action: grant up to 10 allies within 60 ft Advantage on attack rolls and saving throws until the start of your next turn (1/Long Rest or expend 1 Rage use)." },
          { lvl: 14, name: "Rage of the Gods", maxUses: 1, restType: "long", source: "PHB '24", desc: "While raging, gain 1-minute Flight (Speed = Speed), Resistance to Necrotic, Psychic, and Radiant damage, and Reaction (expend 1 Rage) to raise an ally dropped to 0 HP within 30 ft to HP equal to your Barbarian level (1/Long Rest)." }
        ]
      }
    },

    Bard: {
      "College of Dance": {
        features: [
          { lvl: 3, name: "Dazzling Footwork", source: "PHB '24", desc: "While wearing no armor and using no shield: AC equals 10 + DEX mod + CHA mod; use DEX + Martial Arts-style d6 damage (d8 @5, d10 @10, d12 @15) for Unarmed Strikes; make one Unarmed Strike when expending Bardic Inspiration." },
          { lvl: 6, name: "Inspiring Movement", source: "PHB '24", desc: "Reaction when an enemy ends its turn within 5 ft: expend 1 Bardic Inspiration to move half your Speed (and let an ally within 30 ft move half its Speed) without Opportunity Attacks." },
          { lvl: 6, name: "Tandem Footwork", source: "PHB '24", desc: "When rolling Initiative, expend 1 Bardic Inspiration to roll the die and add it to the Initiative of yourself and up to CHA mod allies within 30 ft." },
          { lvl: 14, name: "Leading Evasion", source: "PHB '24", desc: "Take 0 damage on passed DEX saves and half on failed DEX saves, and share this benefit with allies within 5 ft." }
        ]
      },
      "College of Glamour": {
        spells: { 3: ["Charm Person", "Mirror Image"] },
        features: [
          { lvl: 3, name: "Beguiling Magic", source: "PHB '24", desc: "You always have Charm Person and Mirror Image prepared. Immediately after casting an Enchantment or Illusion spell using a slot, force a creature within 60 ft to make a WIS save or become Charmed or Frightened for 1 minute (1/LR or expend Bardic Inspiration)." },
          { lvl: 3, name: "Mantle of Inspiration", source: "PHB '24", desc: "Bonus Action + 1 Bardic Inspiration: grant up to CHA mod allies within 60 ft 2 x Bardic Inspiration die Temp HP and immediate Reaction movement up to their Speed without OAs." },
          { lvl: 6, name: "Mantle of Majesty", maxUses: 1, restType: "long", source: "PHB '24", desc: "Always have Command prepared; Bonus Action to cast Command as a Bonus Action each turn for 1 minute without a slot (1/Long Rest or expend 3rd+ level slot)." },
          { lvl: 14, name: "Unbreakable Majesty", maxUses: 1, restType: "short", source: "PHB '24", desc: "Bonus Action (1 min, 1/SR): whenever a creature first tries to attack you on a turn, it must pass a CHA save or attack someone else (or miss)." }
        ]
      },
      "College of Lore": {
        features: [
          { lvl: 3, name: "Bonus Proficiencies (College of Lore)", source: "PHB '24", desc: "Gain proficiency with any three skills of your choice." },
          { lvl: 3, name: "Cutting Words", source: "PHB '24", desc: "Reaction: expend 1 Bardic Inspiration when a creature within 60 ft makes a damage roll or succeeds on an ability check/attack roll, subtracting the roll." },
          { lvl: 6, name: "Magical Discoveries", source: "PHB '24", desc: "Learn two spells of your choice from the Cleric, Druid, or Wizard spell list (of a level you have slots for); counts as Bard spells and can be swapped on level up." },
          { lvl: 14, name: "Peerless Skill", source: "PHB '24", desc: "When making an ability check or attack roll and failing, expend 1 Bardic Inspiration to add the roll to the check/attack; if it still fails, the die isn't expended." }
        ]
      },
      "College of Valor": {
        features: [
          { lvl: 3, name: "Combat Inspiration", source: "PHB '24", desc: "Allies with your Bardic Inspiration can add the die to Defense (+AC Reaction) or Offense (+weapon/unarmed hit damage)." },
          { lvl: 3, name: "Martial Training", source: "PHB '24", desc: "Gain proficiency with Martial weapons and training with Medium armor and Shields, and you can use Simple or Martial weapons as spellcasting focuses." },
          { lvl: 6, name: "Extra Attack (College of Valor)", source: "PHB '24", desc: "Attack twice whenever you take the Attack action, and you can replace one attack with casting one of your cantrips (1 Action casting time)." },
          { lvl: 14, name: "Battle Magic (College of Valor)", source: "PHB '24", desc: "After you cast a spell that has a casting time of an action, you can make one attack with a weapon as a Bonus Action." }
        ]
      }
    },

    Cleric: {
      "Life Domain": {
        spells: { 3: ["Aid", "Bless", "Cure Wounds", "Lesser Restoration"], 5: ["Mass Healing Word", "Revivify"], 7: ["Aura of Life", "Death Ward"], 9: ["Greater Restoration", "Mass Cure Wounds"] },
        features: [
          { lvl: 3, name: "Disciple of Life", source: "PHB '24", desc: "When a spell you cast using a spell slot restores HP to a creature, that creature regains additional HP equal to 2 + the spell slot's level." },
          { lvl: 3, name: "Life Domain Spells", source: "PHB '24", desc: "Always have your Life Domain spells prepared without counting against your prepared limit." },
          { lvl: 3, name: "Preserve Life", source: "PHB '24", desc: "Magic Action + 1 Channel Divinity: divide 5 x Cleric level HP among Bloodied (<= half max HP) creatures within 30 ft, restoring each up to half its max HP." },
          { lvl: 6, name: "Blessed Healer", source: "PHB '24", desc: "When you cast a spell with a spell slot that restores HP to another creature, you also regain HP equal to 2 + the spell slot's level." },
          { lvl: 17, name: "Supreme Healing", source: "PHB '24", desc: "Instead of rolling dice to restore HP with a spell, use the highest number possible for each die." }
        ]
      },
      "Light Domain": {
        spells: { 3: ["Burning Hands", "Faerie Fire", "Scorching Ray", "See Invisibility"], 5: ["Daylight", "Fireball"], 7: ["Arcane Eye", "Wall of Fire"], 9: ["Flame Strike", "Scrying"] },
        features: [
          { lvl: 3, name: "Light Domain Spells", source: "PHB '24", desc: "Always have your Light Domain spells prepared." },
          { lvl: 3, name: "Radiance of the Dawn", source: "PHB '24", desc: "Magic Action + 1 Channel Divinity: dispel magical darkness within 30 ft and deal 2d10 + Cleric level radiant damage to hostiles in a 30-ft Emanation (CON save half)." },
          { lvl: 3, name: "Warding Flare", maxUses: 1, usesFormula: "wis", restType: "long", source: "PHB '24", desc: "Reaction: when a creature attacks within 30 ft of you, impose Disadvantage on that attack roll (WIS mod [min 1] uses/LR; recharges on Short/Long Rest @6)." },
          { lvl: 6, name: "Improved Warding Flare", source: "PHB '24", desc: "Regain all expended Warding Flare uses on a Short or Long Rest, and grant the target of your Warding Flare 2d6 + WIS mod Temp HP." },
          { lvl: 17, name: "Corona of Light", maxUses: 1, restType: "long", source: "PHB '24", desc: "Magic Action: emit 60-ft bright sunlight for 1 minute; enemies in sunlight have Disadvantage on saves against Radiance of the Dawn and any spell dealing Fire or Radiant damage." }
        ]
      },
      "Trickery Domain": {
        spells: { 3: ["Charm Person", "Disguise Self", "Invisibility", "Pass without Trace"], 5: ["Hypnotic Pattern", "Nondetection"], 7: ["Confusion", "Dimension Door"], 9: ["Dominate Person", "Modify Memory"] },
        features: [
          { lvl: 3, name: "Blessing of the Trickster", source: "PHB '24", desc: "Magic Action: grant yourself or a willing creature within 30 ft Advantage on Stealth checks until your next Long Rest or you use this again." },
          { lvl: 3, name: "Invoke Duplicity", source: "PHB '24", desc: "Bonus Action + 1 Channel Divinity: create an intangible illusory duplicate within 30 ft for 1 minute (No Concentration!). Gain Advantage when both are within 5 ft of target, cast spells from its space, and move it 30 ft as a Bonus Action." },
          { lvl: 3, name: "Trickery Domain Spells", source: "PHB '24", desc: "Always have your Trickery Domain spells prepared." },
          { lvl: 6, name: "Trickster's Transposition", source: "PHB '24", desc: "Whenever you use your Bonus Action to create or move your illusory duplicate, you can teleport to swap places with it." },
          { lvl: 17, name: "Improved Duplicity", source: "PHB '24", desc: "Allies within 5 ft of your duplicate also gain Advantage against enemies within 5 ft of it, and when the illusion ends, heal yourself or an ally within 5 ft of it for Cleric level HP." }
        ]
      },
      "War Domain": {
        spells: { 3: ["Guiding Bolt", "Magic Weapon", "Shield of Faith", "Spiritual Weapon"], 5: ["Crusader's Mantle", "Spirit Guardians"], 7: ["Fire Shield", "Freedom of Movement"], 9: ["Hold Monster", "Steel Wind Strike"] },
        features: [
          { lvl: 3, name: "Guided Strike", source: "PHB '24", desc: "Expend 1 Channel Divinity (no action / Reaction for ally within 30 ft) to add +10 to a missed attack roll." },
          { lvl: 3, name: "War Domain Spells", source: "PHB '24", desc: "Always have your War Domain spells prepared." },
          { lvl: 3, name: "War Priest", maxUses: 1, usesFormula: "wis", restType: "short", source: "PHB '24", desc: "Bonus Action: make one weapon or Unarmed Strike attack (WIS mod [min 1] uses per Short or Long Rest; no Attack action prerequisite!)." },
          { lvl: 6, name: "War God's Blessing", source: "PHB '24", desc: "Expend 1 Channel Divinity to cast Shield of Faith or Spiritual Weapon as a Bonus Action (no Concentration required for 1 minute when cast via Channel Divinity)." },
          { lvl: 17, name: "Avatar of Battle", source: "PHB '24", desc: "You gain Resistance to Bludgeoning, Piercing, and Slashing damage." }
        ]
      }
    },

    Druid: {
      "Circle of the Land": {
        spells: { 3: ["Misty Step"], 5: ["Call Lightning"], 7: ["Freedom of Movement"], 9: ["Tree Stride"] },
        features: [
          { lvl: 3, name: "Circle of the Land Spells", source: "PHB '24", desc: "After each Long Rest choose Arid, Polar, Temperate, or Tropical Land to prepare its full Circle Spell table (swap terrain daily)." },
          { lvl: 3, name: "Land's Aid", source: "PHB '24", desc: "Magic Action + 1 Wild Shape use: 10-ft sphere within 60 ft deals 2d6 necrotic damage (3d6 @10, 4d6 @14; CON save half) to enemies and heals one creature inside for 2d6 (scales to 4d6)." },
          { lvl: 6, name: "Natural Recovery", maxUses: 1, restType: "long", source: "PHB '24", desc: "Cast 1 prepared Circle Spell/LR without a slot; after a Short Rest, recover expended spell slots totaling <= half Druid level rounded up (1/Long Rest)." },
          { lvl: 10, name: "Nature's Ward", source: "PHB '24", desc: "Immunity to the Poisoned condition, and Resistance to the damage type matching your current Land terrain (Fire, Cold, Lightning, or Poison)." },
          { lvl: 14, name: "Nature's Sanctuary", source: "PHB '24", desc: "Magic Action + 1 Wild Shape use: create a 15-ft spectral grove for 1 minute granting Allies Half Cover (+2 AC & DEX saves) and Land Resistance." }
        ]
      },
      "Circle of the Moon": {
        spells: { 3: ["Cure Wounds", "Moonbeam", "Starry Wisp"], 5: ["Conjure Animals"], 7: ["Fount of Moonlight"], 9: ["Mass Cure Wounds"] },
        features: [
          { lvl: 3, name: "Circle Forms", source: "PHB '24", desc: "Wild Shape max CR becomes Druid level / 3 (rounded down, min 1); AC in beast form is max(13 + WIS mod, beast AC); gain Temp HP equal to 3 x Druid level." },
          { lvl: 3, name: "Circle of the Moon Spells", source: "PHB '24", desc: "Always have Cure Wounds, Moonbeam, Starry Wisp (and later Conjure Animals, Fount of Moonlight, Mass Cure Wounds) prepared and castable while in Wild Shape." },
          { lvl: 6, name: "Improved Circle Forms", source: "PHB '24", desc: "Beast attacks can deal Radiant damage, and add your WIS modifier to CON saving throws while in Wild Shape." },
          { lvl: 10, name: "Moonlight Step", maxUses: 1, usesFormula: "wis", restType: "long", source: "PHB '24", desc: "Bonus Action: teleport up to 30 ft and gain Advantage on your next attack roll before end of turn (WIS mod/LR or expend 2nd+ slot)." },
          { lvl: 14, name: "Lunar Form", source: "PHB '24", desc: "Beast hits deal +2d10 radiant damage once per turn, and you can teleport one willing ally within 10 ft with your Moonlight Step." }
        ]
      },
      "Circle of the Sea": {
        spells: { 3: ["Fog Cloud", "Gust of Wind", "Ray of Frost", "Shatter", "Thunderwave"], 5: ["Lightning Bolt", "Water Breathing"], 7: ["Control Water", "Ice Storm"], 9: ["Conjure Elemental", "Hold Monster"] },
        features: [
          { lvl: 3, name: "Circle of the Sea Spells", source: "PHB '24", desc: "Always have your oceanic Circle Spells prepared." },
          { lvl: 3, name: "Wrath of the Sea", source: "PHB '24", desc: "Bonus Action + 1 Wild Shape use: 5-ft Emanation (10 ft @6) for 10 min; Bonus Action each turn forces one creature to make a CON save or take Cold damage equal to d6s = WIS mod (min 1d6) and be pushed 15 ft." },
          { lvl: 6, name: "Aquatic Affinity", source: "PHB '24", desc: "Wrath of the Sea grows to a 10-ft Emanation and you gain a Swim Speed equal to your Speed." },
          { lvl: 10, name: "Stormborn", source: "PHB '24", desc: "While Wrath of the Sea is active, gain a Fly Speed equal to your Speed and Resistance to Cold, Lightning, and Thunder damage." },
          { lvl: 14, name: "Oceanic Gift", source: "PHB '24", desc: "Cast Wrath of the Sea centered on a willing creature within 60 ft (or both you and one ally by spending 2 Wild Shape uses)." }
        ]
      },
      "Circle of Stars": {
        features: [
          { lvl: 3, name: "Star Map", maxUses: 2, usesFormula: "pb", restType: "long", source: "PHB '24", desc: "Learn Guidance and Guiding Bolt; cast Guiding Bolt PB times/LR without a spell slot." },
          { lvl: 3, name: "Starry Form", source: "PHB '24", desc: "Bonus Action + 1 Wild Shape use (10 min): shed bright light and enter Archer (BA 1d8+WIS radiant attack), Chalice (extra 1d8+WIS healing), or Dragon (min roll 10 on INT/WIS/Concentration checks)." },
          { lvl: 6, name: "Cosmic Omen", maxUses: 2, usesFormula: "pb", restType: "long", source: "PHB '24", desc: "Roll a die after Long Rest for Weal (even: Reaction +1d6 to d20 Test) or Woe (odd: Reaction -1d6 to d20 Test) PB times/LR." },
          { lvl: 10, name: "Twinkling Constellations", source: "PHB '24", desc: "Archer & Chalice improve to 2d8+WIS, Dragon grants 20-ft Fly Speed (Hover), and you can swap constellations each turn." },
          { lvl: 14, name: "Full of Stars", source: "PHB '24", desc: "While in Starry Form, you have Resistance to Bludgeoning, Piercing, and Slashing damage." }
        ]
      }
    },

    Fighter: {
      "Battle Master": {
        features: [
          { lvl: 3, name: "Combat Superiority", maxUses: 4, restType: "short", source: "PHB '24", desc: "4 Superiority Dice (d8 -> d10 @10 -> d12 @18; 5 dice @7, 6 @15) recharging on Short/Long Rest; learn 3 maneuvers (+2 @7, +2 @10, +2 @15)." },
          { lvl: 3, name: "Student of War", source: "PHB '24", desc: "Gain proficiency with one type of Artisan's Tools and one Fighter skill of your choice." },
          { lvl: 7, name: "Know Your Enemy", maxUses: 1, restType: "long", source: "PHB '24", desc: "Bonus Action: know whether a creature within 30 ft has Immunities, Resistances, or Vulnerabilities and what they are (1/Long Rest or spend 1 Superiority Die)." },
          { lvl: 10, name: "Improved Combat Superiority", source: "PHB '24", desc: "Your Superiority Dice become d10s (and d12s at 18th level)." },
          { lvl: 15, name: "Relentless", source: "PHB '24", desc: "Once per turn, when you use a maneuver, you can roll 1d8 and use it instead of expending a Superiority Die." },
          { lvl: 18, name: "Ultimate Combat Superiority", source: "PHB '24", desc: "Your Superiority Dice become d12s." }
        ]
      },
      Champion: {
        features: [
          { lvl: 3, name: "Improved Critical", source: "PHB '24", desc: "Your attacks with weapons and Unarmed Strikes score a Critical Hit on a d20 roll of 19 or 20." },
          { lvl: 3, name: "Remarkable Athlete", source: "PHB '24", desc: "Gain Advantage on Initiative rolls and STR (Athletics) checks, and move half your Speed without OAs whenever you score a Critical Hit." },
          { lvl: 7, name: "Additional Fighting Style", source: "PHB '24", desc: "Gain another Fighting Style feat of your choice." },
          { lvl: 10, name: "Heroic Warrior", source: "PHB '24", desc: "In combat, if you start your turn without Heroic Inspiration, you automatically gain Heroic Inspiration." },
          { lvl: 15, name: "Superior Critical", source: "PHB '24", desc: "Your attacks with weapons and Unarmed Strikes score a Critical Hit on a d20 roll of 18–20." },
          { lvl: 18, name: "Survivor", source: "PHB '24", desc: "Gain Advantage on Death Saving Throws (18–20 counts as 20), and at the start of your turn while Bloodied (>0 HP), regain 5 + CON mod HP." }
        ]
      },
      "Eldritch Knight": {
        casterRole: "third",
        spellAbility: "INT",
        spellListClass: "Wizard",
        features: [
          { lvl: 3, name: "Spellcasting (Eldritch Knight)", source: "PHB '24", desc: "Prepare Wizard spells from ANY school (no school restriction in 2024!) using Intelligence as your spellcasting ability." },
          { lvl: 3, name: "War Bond", source: "PHB '24", desc: "Bond with up to two weapons; cannot be disarmed of them while conscious and summon either to your hand as a Bonus Action." },
          { lvl: 7, name: "War Magic", source: "PHB '24", desc: "When taking the Attack action on your turn, you can replace one attack with a casting of one of your Wizard cantrips (1 Action casting time)." },
          { lvl: 10, name: "Eldritch Strike", source: "PHB '24", desc: "When you hit a creature with a weapon attack, it has Disadvantage on its next saving throw against a spell you cast before the end of your next turn." },
          { lvl: 15, name: "Arcane Charge", source: "PHB '24", desc: "When you use Action Surge, you can teleport up to 30 feet to an unoccupied space you can see (before or after the extra action)." },
          { lvl: 18, name: "Improved War Magic", source: "PHB '24", desc: "When taking the Attack action, you can replace TWO of those attacks with a casting of one of your 1st- or 2nd-level Wizard spells (1 Action casting time)." }
        ]
      },
      "Psi Warrior": {
        features: [
          { lvl: 3, name: "Psionic Power", source: "PHB '24", desc: "Pool of Psionic Energy Dice (4 @3, 6 @5, 8 @9, 10 @13, 12 @17; d6->d8->d10->d12; regain 1/SR, all/LR) for Protective Field, Psionic Strike, and Telekinetic Movement." },
          { lvl: 7, name: "Telekinetic Adept", source: "PHB '24", desc: "Unlock Psi-Powered Leap (BA, fly 2x Speed for 1 turn) and Telekinetic Thrust (STR save Prone/push 10 ft on Psionic Strike)." },
          { lvl: 10, name: "Guarded Mind", source: "PHB '24", desc: "Gain Psychic Resistance; if Charmed or Frightened at start of turn, expend 1 Psionic Die to end the condition." },
          { lvl: 15, name: "Bulwark of Force", maxUses: 1, restType: "long", source: "PHB '24", desc: "Bonus Action: shield yourself and up to INT mod creatures within 30 ft with Half Cover (+2 AC & DEX saves) for 1 minute (1/LR or expend 1 Psionic Die)." },
          { lvl: 18, name: "Telekinetic Master", maxUses: 1, restType: "long", source: "PHB '24", desc: "Cast Telekinesis without components (1/LR or expend 1 Psionic Die), and make one weapon attack as a Bonus Action while concentrating on it." }
        ]
      }
    },

    Monk: {
      "Warrior of Mercy": {
        features: [
          { lvl: 3, name: "Hand of Harm", source: "PHB '24", desc: "Once per turn on an Unarmed Strike hit, expend 1 Focus Point to deal extra Necrotic damage equal to 1 Martial Arts die + WIS mod." },
          { lvl: 3, name: "Hand of Healing", source: "PHB '24", desc: "Magic Action (1 FP, or replace 1 Flurry of Blows strike): restore HP equal to 1 Martial Arts die + WIS mod." },
          { lvl: 3, name: "Implements of Mercy", source: "PHB '24", desc: "Gain proficiency in Insight and Medicine, and with the Herbalism Kit." },
          { lvl: 6, name: "Physician's Touch", source: "PHB '24", desc: "Hand of Healing ends Blinded, Deafened, Paralyzed, Poisoned, or Stunned; Hand of Harm applies Poisoned until end of your next turn (no save)." },
          { lvl: 11, name: "Flurry of Healing and Harm", source: "PHB '24", desc: "Use Hand of Healing on Flurry strikes without spending extra Focus, and use Hand of Harm with Flurry without spending extra Focus (WIS mod/LR)." },
          { lvl: 17, name: "Hand of Ultimate Mercy", maxUses: 1, restType: "long", source: "PHB '24", desc: "Magic Action + 5 FP: revive a creature dead <=24 hours with 4d10 + WIS mod HP, removing non-exhaustion conditions (1/Long Rest)." }
        ]
      },
      "Warrior of Shadow": {
        spells: { 3: ["Darkness", "Minor Illusion"] },
        features: [
          { lvl: 3, name: "Shadow Arts", source: "PHB '24", desc: "Learn Minor Illusion; spend 1 Focus Point (Magic Action) to cast Darkness (no V/M components) for 1 min — you can see through it with Darkvision up to 60 ft." },
          { lvl: 6, name: "Shadow Step", source: "PHB '24", desc: "Bonus Action in Dim Light or Darkness: teleport 60 ft to another Dim Light/Darkness space and gain Advantage on your next melee attack before end of turn." },
          { lvl: 11, name: "Improved Shadow Step", source: "PHB '24", desc: "Spend 1 FP when using Shadow Step to ignore the Dim Light/Darkness requirement at origin and destination, and make 1 Unarmed Strike immediately after teleporting." },
          { lvl: 17, name: "Cloak of Shadows", source: "PHB '24", desc: "Magic Action + 3 FP in Dim Light/Darkness: become Invisible for 1 min, pass through creatures/objects as difficult terrain, and use Flurry of Blows without spending Focus." }
        ]
      },
      "Warrior of the Elements": {
        spells: { 3: ["Elementalism"] },
        features: [
          { lvl: 3, name: "Elemental Attunement", source: "PHB '24", desc: "At start of turn spend 1 Focus Point for 10 min: Unarmed Strikes gain +10 ft reach, deal Acid/Cold/Fire/Lightning/Thunder damage, and force STR save to push/pull 10 ft." },
          { lvl: 3, name: "Manipulate Elements", source: "PHB '24", desc: "You know the Elementalism cantrip (Wisdom)." },
          { lvl: 6, name: "Elemental Burst", source: "PHB '24", desc: "Magic Action + 2 FP (120 ft range, 20-ft sphere): deal 3 Martial Arts dice (4 dice @11, 5 dice @17) elemental damage (DEX save half)." },
          { lvl: 11, name: "Stride of the Elements", source: "PHB '24", desc: "While Elemental Attunement is active, gain a Fly Speed and Swim Speed equal to your Speed." },
          { lvl: 17, name: "Elemental Epitome", source: "PHB '24", desc: "While Elemental Attunement is active, gain Resistance to your chosen element, +20 ft Speed with Step of the Wind, and +1 Martial Arts die elemental damage once/turn." }
        ]
      },
      "Warrior of the Open Hand": {
        features: [
          { lvl: 3, name: "Open Hand Technique", source: "PHB '24", desc: "Each Flurry of Blows hit can Addle (no Opportunity Attacks), Push (15 ft on failed STR save), or Topple (Prone on failed DEX save)." },
          { lvl: 6, name: "Wholeness of Body", maxUses: 1, usesFormula: "wis", restType: "long", source: "PHB '24", desc: "Bonus Action: heal yourself for 1 Martial Arts die + WIS mod HP (WIS mod [min 1] uses per Long Rest)." },
          { lvl: 11, name: "Fleet Step", source: "PHB '24", desc: "Whenever you take a Bonus Action other than Step of the Wind, you can also use Step of the Wind immediately as part of that same Bonus Action." },
          { lvl: 17, name: "Quivering Palm", source: "PHB '24", desc: "Spend 4 FP on an Unarmed Strike hit to implant lethal vibrations (dismiss as Action within days = Monk level: CON save for 10d12 Force damage, half on success)." }
        ]
      }
    },

    Paladin: {
      "Oath of Devotion": {
        spells: { 3: ["Protection from Evil and Good", "Shield of Faith"], 5: ["Aid", "Zone of Truth"], 9: ["Beacon of Hope", "Dispel Magic"], 13: ["Freedom of Movement", "Guardian of Faith"], 17: ["Commune", "Flame Strike"] },
        features: [
          { lvl: 3, name: "Oath of Devotion Spells", source: "PHB '24", desc: "Always have your Oath of Devotion spells prepared." },
          { lvl: 3, name: "Sacred Weapon", source: "PHB '24", desc: "When taking the Attack action, expend 1 Channel Divinity (no action): for 10 min add CHA mod (min +1) to attack rolls, emit 20/20 ft light, and deal Radiant or normal damage." },
          { lvl: 7, name: "Aura of Devotion", source: "PHB '24", desc: "You and allies in your Aura of Protection have Immunity to the Charmed condition." },
          { lvl: 15, name: "Smite of Protection", source: "PHB '24", desc: "Your Divine Smite grants Half Cover (+2 AC and DEX saves) to yourself and allies in your Aura of Protection until the start of your next turn." },
          { lvl: 20, name: "Holy Nimbus", maxUses: 1, restType: "long", source: "PHB '24", desc: "Bonus Action: 30-ft bright sunlight emanation for 10 min; allies get Advantage on saves vs spells, enemies starting turns inside take CHA+PB radiant damage (1/LR or expend 5th-level slot)." }
        ]
      },
      "Oath of Glory": {
        spells: { 3: ["Guiding Bolt", "Heroism"], 5: ["Enhance Ability", "Magic Weapon"], 9: ["Haste", "Protection from Energy"], 13: ["Compulsion", "Freedom of Movement"], 17: ["Legend Lore", "Yolande's Regal Presence"] },
        features: [
          { lvl: 3, name: "Inspiring Smite", source: "PHB '24", desc: "Immediately after casting Divine Smite, expend 1 Channel Divinity (no action) to distribute 2d8 + Paladin level Temp HP among allies within 30 ft." },
          { lvl: 3, name: "Oath of Glory Spells", source: "PHB '24", desc: "Always have your Oath of Glory spells prepared." },
          { lvl: 3, name: "Peerless Athlete", source: "PHB '24", desc: "Bonus Action + 1 Channel Divinity: for 1 hour gain Advantage on Athletics & Acrobatics checks and +10 ft jump distance." },
          { lvl: 7, name: "Aura of Alacrity", source: "PHB '24", desc: "Your Speed increases by +10 ft, and allies starting their turn within your Aura gain +10 ft Speed until end of turn." },
          { lvl: 15, name: "Glorious Defense", maxUses: 1, usesFormula: "cha", restType: "long", source: "PHB '24", desc: "Reaction: grant yourself or an ally within 10 ft +CHA mod AC against an attack; if it misses, make one melee weapon attack against the attacker (CHA mod/LR)." },
          { lvl: 20, name: "Living Legend", maxUses: 1, restType: "long", source: "PHB '24", desc: "Bonus Action (10 min): +CHA bonus on CHA checks, turn missed attacks into hits once/turn, Reaction reroll failed save (1/LR or 5th slot)." }
        ]
      },
      "Oath of the Ancients": {
        spells: { 3: ["Ensnaring Strike", "Speak with Animals"], 5: ["Misty Step", "Moonbeam"], 9: ["Plant Growth", "Protection from Energy"], 13: ["Ice Storm", "Stoneskin"], 17: ["Commune with Nature", "Tree Stride"] },
        features: [
          { lvl: 3, name: "Nature's Wrath", source: "PHB '24", desc: "Magic Action + 1 Channel Divinity: spectral vines attempt to Restrain creatures of your choice within 15 ft for 1 min on a failed STR save." },
          { lvl: 3, name: "Oath of the Ancients Spells", source: "PHB '24", desc: "Always have your Oath of the Ancients spells prepared." },
          { lvl: 7, name: "Aura of Warding", source: "PHB '24", desc: "You and allies in your Aura of Protection gain Resistance to Necrotic, Psychic, and Radiant damage." },
          { lvl: 15, name: "Undying Sentinel", maxUses: 1, restType: "long", source: "PHB '24", desc: "When dropped to 0 HP (not killed outright), heal HP equal to 3 x Paladin level instead (1/LR), and you suffer none of old age's frailties." },
          { lvl: 20, name: "Elder Champion", maxUses: 1, restType: "long", source: "PHB '24", desc: "Bonus Action (1 min): regain 10 HP/turn, cast 1-Action Paladin spells as Bonus Actions, enemies in Aura have Disadvantage vs Paladin spells (1/LR or 5th slot)." }
        ]
      },
      "Oath of Vengeance": {
        spells: { 3: ["Bane", "Hunter's Mark"], 5: ["Hold Person", "Misty Step"], 9: ["Haste", "Protection from Energy"], 13: ["Banishment", "Dimension Door"], 17: ["Hold Monster", "Scrying"] },
        features: [
          { lvl: 3, name: "Oath of Vengeance Spells", source: "PHB '24", desc: "Always have your Oath of Vengeance spells prepared." },
          { lvl: 3, name: "Vow of Enmity", source: "PHB '24", desc: "When taking the Attack action, expend 1 Channel Divinity (no action): gain Advantage on attacks vs one creature within 30 ft for 1 minute (transferable on 0 HP)." },
          { lvl: 7, name: "Relentless Avenger", source: "PHB '24", desc: "When hitting a creature with an Opportunity Attack, reduce its Speed to 0 until end of current turn and move half your Speed without OAs." },
          { lvl: 15, name: "Soul of Vengeance", source: "PHB '24", desc: "When your Vow of Enmity target makes an attack roll, Reaction to immediately make a melee weapon or Unarmed Strike attack against it." },
          { lvl: 20, name: "Avenging Angel", maxUses: 1, restType: "long", source: "PHB '24", desc: "Bonus Action (10 min): gain 60-ft Fly Speed (Hover) and 30-ft Frighten aura (WIS save); Advantage on attacks vs Frightened foes (1/LR or 5th slot)." }
        ]
      }
    },

    Ranger: {
      "Beast Master": {
        features: [
          { lvl: 3, name: "Primal Companion", source: "PHB '24", desc: "Bond with a Primal Beast (Beast of the Land, Sea, or Sky) scaling with PB/WIS; command via Bonus Action or sacrificing one Attack action attack." },
          { lvl: 7, name: "Exceptional Training", source: "PHB '24", desc: "Bonus Action allows your beast to Dash, Disengage, Dodge, or Help; beast attacks can deal Force damage." },
          { lvl: 11, name: "Bestial Fury", source: "PHB '24", desc: "Your beast makes two attacks when using Beast's Strike, and its first hit deals extra Hunter's Mark damage if marked." },
          { lvl: 15, name: "Share Spells", source: "PHB '24", desc: "When you cast a spell targeting yourself, you can also affect your Primal Companion within 30 ft." }
        ]
      },
      "Fey Wanderer": {
        spells: { 3: ["Charm Person"], 5: ["Misty Step"], 9: ["Summon Fey"], 13: ["Dimension Door"], 17: ["Mislead"] },
        features: [
          { lvl: 3, name: "Dreadful Strikes", source: "PHB '24", desc: "Deal +1d4 psychic damage (+1d6 @11) to each creature you hit with a weapon attack (once per turn per target)." },
          { lvl: 3, name: "Fey Wanderer Spells", source: "PHB '24", desc: "Always have your Fey Wanderer spells prepared." },
          { lvl: 3, name: "Otherworldly Glamour", source: "PHB '24", desc: "Add your WIS mod (min +1) to Charisma checks, and gain proficiency in Deception, Performance, or Persuasion." },
          { lvl: 7, name: "Beguiling Twist", source: "PHB '24", desc: "Advantage on saves vs Charmed/Frightened; Reaction when someone within 120 ft succeeds vs Charm/Fear to force another creature to save (1 min)." },
          { lvl: 11, name: "Fey Reinforcements", maxUses: 1, restType: "long", source: "PHB '24", desc: "Cast Summon Fey once/LR without a spell slot, and optionally cast without Concentration for a 1-minute duration." },
          { lvl: 15, name: "Misty Wanderer", maxUses: 1, usesFormula: "wis", restType: "long", source: "PHB '24", desc: "Cast Misty Step WIS mod times/LR without a slot and bring one willing creature within 5 ft." }
        ]
      },
      "Gloom Stalker": {
        spells: { 3: ["Disguise Self"], 5: ["Rope Trick"], 9: ["Fear"], 13: ["Greater Invisibility"], 17: ["Seeming"] },
        features: [
          { lvl: 3, name: "Dread Ambusher", maxUses: 1, usesFormula: "wis", restType: "long", source: "PHB '24", desc: "+WIS mod to Initiative, +10 ft Speed on Turn 1, and deal +2d6 psychic damage (2d8 @11) on weapon hits WIS mod times/LR." },
          { lvl: 3, name: "Gloom Stalker Spells", source: "PHB '24", desc: "Always have your Gloom Stalker spells prepared." },
          { lvl: 3, name: "Umbral Sight", source: "PHB '24", desc: "Gain 60-ft Darkvision (+30 ft if already possessed) and the Invisible condition against Darkvision-reliant foes while in Darkness." },
          { lvl: 7, name: "Iron Mind", source: "PHB '24", desc: "Gain proficiency in Wisdom saving throws (or INT/CHA if already proficient in WIS)." },
          { lvl: 11, name: "Stalker's Flurry", source: "PHB '24", desc: "Dread Ambusher bonus damage increases to 2d8 psychic and triggers either a second Sudden Strike attack on another target within 5 ft or Frightened (WIS save)." },
          { lvl: 15, name: "Shadowy Dodge", source: "PHB '24", desc: "Reaction when an attack roll targets you: impose Disadvantage and teleport 30 ft to an unoccupied space after the attack." }
        ]
      },
      Hunter: {
        features: [
          { lvl: 3, name: "Hunter's Lore", source: "PHB '24", desc: "While a creature is marked by your Hunter's Mark, immediately learn all its Damage/Condition Immunities, Resistances, and Vulnerabilities." },
          { lvl: 3, name: "Hunter's Prey", source: "PHB '24", desc: "Choose Colossus Slayer (+1d8 weapon damage 1/turn vs damaged foe) or Horde Breaker (free second weapon attack vs adjacent foe); swappable on Short/Long Rest." },
          { lvl: 7, name: "Defensive Tactics", source: "PHB '24", desc: "Choose Escape the Horde (OAs against you have Disadvantage) or Multiattack Defense (Advantage on saves/Disadvantage on subsequent attacks after a hit); swappable on Short/Long Rest." },
          { lvl: 11, name: "Superior Hunter's Prey", source: "PHB '24", desc: "Once per turn when hitting with Hunter's Mark, deal your Hunter's Mark extra damage to a second creature within 30 ft of the first." },
          { lvl: 15, name: "Superior Hunter's Defense", source: "PHB '24", desc: "Reaction when taking damage: gain Resistance to that damage and all subsequent damage of that type until end of current turn." }
        ]
      }
    },

    Rogue: {
      "Arcane Trickster": {
        casterRole: "third",
        spellAbility: "INT",
        spellListClass: "Wizard",
        features: [
          { lvl: 3, name: "Spellcasting (Arcane Trickster)", source: "PHB '24", desc: "Prepare Wizard spells from ANY school (no Enchantment/Illusion restriction!) using Intelligence." },
          { lvl: 3, name: "Mage Hand Legerdemain", source: "PHB '24", desc: "Cast Mage Hand (Invisible hand); control it via Cunning Action Bonus Action to stow/retrieve items or pick locks/disarm traps at 30 ft." },
          { lvl: 9, name: "Magical Ambush", source: "PHB '24", desc: "If you have the Invisible condition when you cast a spell on a creature, it has Disadvantage on its save against that spell." },
          { lvl: 13, name: "Versatile Trickster", source: "PHB '24", desc: "Use Cunning Strike's Trip option against both your target and one other creature within 5 ft of your Mage Hand." },
          { lvl: 17, name: "Spell Thief", maxUses: 1, restType: "long", source: "PHB '24", desc: "Reaction when targeted/in area of a spell: negate its effect on you (DEX vs Spellcasting save) and steal knowledge of the spell for 8 hours (1/Long Rest)." }
        ]
      },
      Assassin: {
        features: [
          { lvl: 3, name: "Assassinate", source: "PHB '24", desc: "Advantage on Initiative rolls. During Round 1, Advantage against creatures that haven't acted yet, and Sneak Attacks in Round 1 deal +Rogue level bonus damage." },
          { lvl: 3, name: "Assassin's Tools", source: "PHB '24", desc: "Gain proficiency with Disguise Kit and Poisoner's Kit." },
          { lvl: 9, name: "Infiltration Expertise", source: "PHB '24", desc: "Master mimicry (Advantage on Deception/Performance) and Roving Aim (use Steady Aim even if you moved up to your Speed)." },
          { lvl: 13, name: "Envenom Weapons", source: "PHB '24", desc: "Cunning Strike's Poison effect ignores Poison Resistance and deals +2d6 Poison damage on a failed CON save." },
          { lvl: 17, name: "Death Strike", source: "PHB '24", desc: "When hitting with Sneak Attack during Round 1, force target to make a CON save or suffer DOUBLE damage from the attack." }
        ]
      },
      Soulknife: {
        features: [
          { lvl: 3, name: "Psionic Power (Soulknife)", source: "PHB '24", desc: "Pool of Psionic Energy Dice (4 @3 -> 12 @17; d6->d12; regain 1/SR, all/LR) powering Psi-Bolstered Knack (+die to failed proficient check) and Psychic Whispers (group telepathy)." },
          { lvl: 3, name: "Psychic Blades", source: "PHB '24", desc: "Manifest Finesse Thrown (60/120) psychic blades (1d6 psychic main + 1d4 psychic Bonus Action strike) qualifying for Vex Weapon Mastery!" },
          { lvl: 9, name: "Soul Blades", source: "PHB '24", desc: "Homing Strikes (spend 1 die on miss to turn it into a hit) and Psychic Teleportation (BA + 1 die to teleport 10 x roll ft)." },
          { lvl: 13, name: "Psychic Veil", maxUses: 1, restType: "long", source: "PHB '24", desc: "Magic Action: become Invisible for 1 hour (1/LR or expend 1 Psionic Die)." },
          { lvl: 17, name: "Rend Mind", maxUses: 1, restType: "long", source: "PHB '24", desc: "When dealing Sneak Attack damage with Psychic Blades, force WIS save or Stun target for 1 minute (1/LR or 3 Psionic Dice)." }
        ]
      },
      Thief: {
        features: [
          { lvl: 3, name: "Fast Hands", source: "PHB '24", desc: "Use Cunning Action for Sleight of Hand checks with Thieves' Tools OR to take the Utilize / Magic (use magic item/spell scroll!) action." },
          { lvl: 3, name: "Second-Story Work", source: "PHB '24", desc: "Gain a Climb Speed equal to your Speed, and determine Jump distance using DEX instead of STR." },
          { lvl: 9, name: "Supreme Sneak", source: "PHB '24", desc: "Gain Stealth Attack Cunning Strike option (1d6): keep Invisible condition after attacking if ending turn behind 3/4 or Total Cover." },
          { lvl: 13, name: "Use Magic Device", source: "PHB '24", desc: "Attune to up to 4 magic items, roll d6 (on 6 don't expend charge) when using charged items, and cast any Spell Scroll (INT Arcana check for level >=1)." },
          { lvl: 17, name: "Thief's Reflexes", source: "PHB '24", desc: "Take two turns during Round 1 of any combat (at your Initiative and Initiative minus 10)." }
        ]
      }
    },

    Sorcerer: {
      "Aberrant Sorcery": {
        spells: { 3: ["Arms of Hadar", "Calm Emotions", "Detect Thoughts", "Dissonant Whispers", "Mind Sliver"], 5: ["Hunger of Hadar", "Sending"], 7: ["Evard's Black Tentacles", "Summon Aberration"], 9: ["Rary's Telepathic Bond", "Telekinesis"] },
        features: [
          { lvl: 3, name: "Psionic Spells", source: "PHB '24", desc: "Always have your Aberrant Psionic Spells prepared (Mind Sliver + expanded Divination/Enchantment list)." },
          { lvl: 3, name: "Telepathic Speech", source: "PHB '24", desc: "Bonus Action: form a telepathic link with a creature within 30 ft (communicable up to miles = CHA mod) for minutes = Sorcerer level." },
          { lvl: 6, name: "Psionic Sorcery", source: "PHB '24", desc: "Cast Psionic Spells by expending Sorcery Points equal to the spell's level, bypassing V, S, and non-consumed Material components." },
          { lvl: 6, name: "Psychic Defenses", source: "PHB '24", desc: "Resistance to Psychic damage and Advantage on saves against being Charmed or Frightened." },
          { lvl: 14, name: "Revelation in Flesh", source: "PHB '24", desc: "Bonus Action (1+ SP for 10 min): gain Flight/Hover (40 ft), See Invisibility (60 ft), Swim Speed (2x Speed), or squeeze through 1-inch spaces." },
          { lvl: 18, name: "Warping Implosion", maxUses: 1, restType: "long", source: "PHB '24", desc: "Magic Action: teleport 120 ft and pull foes within 30 ft of origin for 3d10 Force damage (STR save half; 1/LR or 5 SP)." }
        ]
      },
      "Clockwork Sorcery": {
        spells: { 3: ["Aid", "Alarm", "Lesser Restoration", "Protection from Evil and Good"], 5: ["Dispel Magic", "Protection from Energy"], 7: ["Freedom of Movement", "Summon Construct"], 9: ["Greater Restoration", "Wall of Force"] },
        features: [
          { lvl: 3, name: "Clockwork Spells", source: "PHB '24", desc: "Always have your Mechanus Clockwork Spells prepared." },
          { lvl: 3, name: "Restore Balance", maxUses: 2, usesFormula: "pb", restType: "long", source: "PHB '24", desc: "Reaction: prevent Advantage or Disadvantage from affecting a d20 Test within 60 ft (PB uses per Long Rest)." },
          { lvl: 6, name: "Bastion of Law", source: "PHB '24", desc: "Magic Action (1–5 SP): surround a creature within 30 ft with d8s (spent SP) to reduce incoming damage." },
          { lvl: 14, name: "Trance of Order", maxUses: 1, restType: "long", source: "PHB '24", desc: "Bonus Action (1 min): attackers gain no Advantage against you and your d20 Test rolls of 9 or lower become 10 (1/LR or 5 SP)." },
          { lvl: 18, name: "Clockwork Cavalcade", maxUses: 1, restType: "long", source: "PHB '24", desc: "Magic Action (30-ft Cube): distribute 100 HP healing, repair objects, and dispel spells <=6th level (1/LR or 7 SP)." }
        ]
      },
      "Draconic Sorcery": {
        spells: { 3: ["Alter Self", "Chromatic Orb", "Command", "Dragon's Breath"], 5: ["Fear", "Fly"], 7: ["Arcane Eye", "Charm Monster"], 9: ["Legend Lore", "Summon Dragon"] },
        features: [
          { lvl: 3, name: "Draconic Resilience", source: "PHB '24", desc: "Max HP increases by +3 at 3rd level and +1 per Sorcerer level thereafter; while unarmored, base AC equals 10 + DEX mod + CHA mod." },
          { lvl: 3, name: "Draconic Spells", source: "PHB '24", desc: "Always have your Draconic Sorcery spells prepared." },
          { lvl: 6, name: "Elemental Affinity", source: "PHB '24", desc: "Choose Acid, Cold, Fire, Lightning, or Poison; gain Resistance to it and add CHA mod to one damage roll of spells dealing that type." },
          { lvl: 14, name: "Dragon Wings", source: "PHB '24", desc: "Bonus Action: manifest spectral wings gaining a Fly Speed of 60 feet for 1 hour (1/LR or spend 3 SP)." },
          { lvl: 18, name: "Dragon Companion", maxUses: 1, restType: "long", source: "PHB '24", desc: "Cast Summon Dragon once/LR without a material component or spell slot, and optionally cast without Concentration for 1 minute." }
        ]
      },
      "Wild Magic Sorcery": {
        features: [
          { lvl: 3, name: "Wild Magic Surge", source: "PHB '24", desc: "Immediately after casting a Sorcerer spell with a slot, roll d20; on a 20, roll on the updated 2024 Wild Magic Surge table." },
          { lvl: 3, name: "Tides of Chaos", maxUses: 1, restType: "long", source: "PHB '24", desc: "Gain Advantage on one d20 Test (attack, check, or save); recharges after finishing a Long Rest or casting a 1st+ Sorcerer spell (automatically triggers Wild Magic Surge)." },
          { lvl: 6, name: "Bend Luck", source: "PHB '24", desc: "Reaction + 1 Sorcery Point (reduced from 2 SP!): add or subtract 1d4 from another creature's d20 Test within 30 ft." },
          { lvl: 14, name: "Controlled Chaos", source: "PHB '24", desc: "Roll twice on the Wild Magic Surge table whenever rolling and choose either number." },
          { lvl: 18, name: "Tamed Surge", maxUses: 1, restType: "long", source: "PHB '24", desc: "When triggering Wild Magic Surge, choose ANY non-last result on the Wild Magic Surge table instead of rolling (1/Long Rest)." }
        ]
      }
    },

    Warlock: {
      "Archfey Patron": {
        spells: { 3: ["Calm Emotions", "Faerie Fire", "Misty Step", "Phantasmal Force", "Sleep"], 5: ["Blink", "Plant Growth"], 7: ["Dominate Beast", "Greater Invisibility"], 9: ["Dominate Person", "Seeming"] },
        features: [
          { lvl: 3, name: "Archfey Spells", source: "PHB '24", desc: "Always have your Archfey Patron spells prepared (including Misty Step)." },
          { lvl: 3, name: "Steps of the Fey", maxUses: 1, usesFormula: "cha", restType: "long", source: "PHB '24", desc: "Cast Misty Step CHA mod (min 1) times/LR without a slot; apply Refreshing Step (+1d10 Temp HP) or Taunting Step (WIS save Disadvantage on attacks vs others)." },
          { lvl: 6, name: "Misty Escape", source: "PHB '24", desc: "Reaction when taking damage: cast Misty Step without a slot (also unlock Vanishing Step [Invisible] and Dreadful Step [2d10 psychic DEX save])." },
          { lvl: 10, name: "Beguiling Defenses", source: "PHB '24", desc: "Immunity to Charmed; Reaction when damaged to halve damage and force attacker to make WIS save or take 2d10 psychic damage (1/LR or Pact Slot)." },
          { lvl: 14, name: "Bewitching Magic", source: "PHB '24", desc: "Whenever you cast an Enchantment or Illusion spell using an Action and a Pact Slot, immediately cast Misty Step as part of the same Action without using a slot/Steps charge." }
        ]
      },
      "Celestial Patron": {
        spells: { 3: ["Aid", "Cure Wounds", "Guiding Bolt", "Lesser Restoration", "Light", "Sacred Flame"], 5: ["Daylight", "Revivify"], 7: ["Guardian of Faith", "Wall of Fire"], 9: ["Greater Restoration", "Summon Celestial"] },
        features: [
          { lvl: 3, name: "Celestial Spells", source: "PHB '24", desc: "Learn Light and Sacred Flame, and always have your Celestial Patron spells prepared." },
          { lvl: 3, name: "Healing Light", maxUses: 2, usesFormula: "1+lvl", restType: "long", source: "PHB '24", desc: "Bonus Action: heal a creature within 60 ft by spending d6s from a pool of 1 + Warlock level dice (max dice spent per turn = CHA mod, min 1)." },
          { lvl: 6, name: "Radiant Soul", source: "PHB '24", desc: "Resistance to Radiant damage; once per turn add CHA mod to one Radiant or Fire spell damage roll." },
          { lvl: 10, name: "Celestial Resilience", source: "PHB '24", desc: "Gain Warlock level + CHA mod Temp HP after a Short/Long Rest (or Magical Cunning!), and grant up to 5 allies half Warlock level + CHA mod Temp HP." },
          { lvl: 14, name: "Searing Vengeance", maxUses: 1, restType: "long", source: "PHB '24", desc: "When making a Death Save (or ally within 30 ft does): restore half max HP, deal 2d8 + CHA radiant to enemies within 30 ft, and Blind them until end of current turn (1/Long Rest)." }
        ]
      },
      "Fiend Patron": {
        spells: { 3: ["Burning Hands", "Command", "Scorching Ray", "Suggestion"], 5: ["Fireball", "Stinking Cloud"], 7: ["Fire Shield", "Wall of Fire"], 9: ["Geas", "Insect Plague"] },
        features: [
          { lvl: 3, name: "Dark One's Blessing", source: "PHB '24", desc: "When reducing an enemy to 0 HP (OR when an enemy within 10 ft drops to 0 HP!), gain Temp HP equal to CHA mod + Warlock level." },
          { lvl: 3, name: "Fiend Spells", source: "PHB '24", desc: "Always have your Fiend Patron spells prepared." },
          { lvl: 6, name: "Dark One's Own Luck", maxUses: 1, usesFormula: "cha", restType: "long", source: "PHB '24", desc: "Add 1d10 to an ability check or saving throw after rolling (CHA mod [min 1] uses per Long Rest)." },
          { lvl: 10, name: "Fiendish Resilience", source: "PHB '24", desc: "Choose any damage type (except Force) after each Short or Long Rest to gain Resistance to it." },
          { lvl: 14, name: "Hurl Through Hell", maxUses: 1, restType: "long", source: "PHB '24", desc: "Once per turn on an attack hit, force a CHA save to banish target through lower planes until end of your next turn; non-Fiends take 8d10 psychic damage (1/LR or 1 Pact Slot)." }
        ]
      },
      "Great Old One Patron": {
        spells: { 3: ["Detect Thoughts", "Dissonant Whispers", "Phantasmal Force", "Tasha's Hideous Laughter"], 5: ["Clairvoyance", "Hunger of Hadar"], 7: ["Confusion", "Summon Aberration"], 9: ["Modify Memory", "Telekinesis"] },
        features: [
          { lvl: 3, name: "Awakened Mind", source: "PHB '24", desc: "Bonus Action: form telepathy (30 ft) allowing two-way telepathic speech for minutes = Warlock level." },
          { lvl: 3, name: "Great Old One Spells", source: "PHB '24", desc: "Always have your Great Old One Patron spells prepared." },
          { lvl: 3, name: "Psychic Spells", source: "PHB '24", desc: "Deal Psychic damage instead of normal damage for any Warlock spell, and cast Illusion/Enchantment Warlock spells without Verbal or Somatic components." },
          { lvl: 6, name: "Clairvoyant Combatant", maxUses: 1, usesFormula: "cha", restType: "short", source: "PHB '24", desc: "When using Awakened Mind on a creature, force WIS save for Disadvantage on its attacks vs you and Advantage on yours vs it for combat (CHA mod/SR/LR)." },
          { lvl: 10, name: "Eldritch Hex", source: "PHB '24", desc: "Always have Hex prepared; target of your Hex also has Disadvantage on saving throws with the chosen ability." },
          { lvl: 10, name: "Thought Shield", source: "PHB '24", desc: "Resistance to Psychic damage; thoughts can't be read unless allowed, and psychic attackers take equal Psychic damage." },
          { lvl: 14, name: "Create Thrall", source: "PHB '24", desc: "Cast Summon Aberration without components (1 min, concentration-free, Temp HP = Warlock level, deals Hex bonus psychic damage)." }
        ]
      }
    },

    Wizard: {
      Abjurer: {
        features: [
          { lvl: 3, name: "Abjuration Savant", source: "PHB '24", desc: "Add 2 free Abjuration spells to your Spellbook now + 1 additional Abjuration spell whenever you unlock a new spell slot level (3/5/7/9/11/13/15/17)." },
          { lvl: 3, name: "Arcane Ward", source: "PHB '24", desc: "Protective ward (HP = 2 x Wizard level + INT mod) absorbs damage before you take it; recharge 2 x spell level HP whenever casting Abjuration spells with a slot." },
          { lvl: 6, name: "Projected Ward", source: "PHB '24", desc: "Reaction: when a creature within 30 ft takes damage, make your Arcane Ward absorb that damage." },
          { lvl: 10, name: "Spell Breaker", source: "PHB '24", desc: "Always have Counterspell and Dispel Magic prepared; cast either as a Bonus Action adding PB to ability checks, and don't expend the slot if casting fails." },
          { lvl: 14, name: "Spell Resistance", source: "PHB '24", desc: "Advantage on saving throws against spells, and Resistance to the damage of spells." }
        ]
      },
      Diviner: {
        features: [
          { lvl: 3, name: "Divination Savant", source: "PHB '24", desc: "Add 2 free Divination spells to your Spellbook now + 1 additional Divination spell whenever you unlock a new spell slot level." },
          { lvl: 3, name: "Portent", maxUses: 2, restType: "long", source: "PHB '24", desc: "Roll two d20s after each Long Rest (three @14); replace any visible d20 Test roll made by you or a creature you can see before rolling." },
          { lvl: 6, name: "Expert Divination", source: "PHB '24", desc: "Casting a 2nd+ level Divination spell restores one expended lower-level spell slot (max 5th level)." },
          { lvl: 10, name: "The Third Eye", maxUses: 1, restType: "short", source: "PHB '24", desc: "Bonus Action: gain 120-ft Darkvision, Ethereal Sight (60 ft), Read Any Language, or See Invisibility (60 ft) until Short/Long Rest." },
          { lvl: 14, name: "Greater Portent", source: "PHB '24", desc: "Roll three d20s for your Portent feature instead of two." }
        ]
      },
      Evoker: {
        features: [
          { lvl: 3, name: "Evocation Savant", source: "PHB '24", desc: "Add 2 free Evocation spells to your Spellbook now + 1 additional Evocation spell whenever you unlock a new spell slot level." },
          { lvl: 3, name: "Potent Cantrip", source: "PHB '24", desc: "When casting a cantrip and missing with the attack OR the target succeeds on its save, target takes half the cantrip's damage (moved from Lv 6!)." },
          { lvl: 6, name: "Sculpt Spells", source: "PHB '24", desc: "Protect 1 + spell level allies inside your Evocation spells so they automatically pass saves and take 0 damage (moved from Lv 2!)." },
          { lvl: 10, name: "Empowered Evocation", source: "PHB '24", desc: "Add your Intelligence modifier (min +1) to one damage roll of any Wizard Evocation spell you cast." },
          { lvl: 14, name: "Overchannel", source: "PHB '24", desc: "Deal maximum damage with a 1st–5th level Wizard spell (first use/LR free; subsequent uses deal increasing 2d12 necrotic damage per spell level)." }
        ]
      },
      Illusionist: {
        features: [
          { lvl: 3, name: "Illusion Savant", source: "PHB '24", desc: "Add 2 free Illusion spells to your Spellbook now + 1 additional Illusion spell whenever you unlock a new spell slot level." },
          { lvl: 3, name: "Improved Illusions", source: "PHB '24", desc: "Cast Illusion spells without Verbal components; +60 ft range if range >=10 ft; learn Minor Illusion creating both sound and image, castable as a Bonus Action!" },
          { lvl: 6, name: "Phantasmal Creatures", maxUses: 1, restType: "long", source: "PHB '24", desc: "Always have Summon Beast and Summon Fey prepared; cast either once/LR without a slot as Illusion spells (half HP, no material cost)." },
          { lvl: 10, name: "Illusory Self", maxUses: 1, restType: "short", source: "PHB '24", desc: "Reaction: interpose an illusory duplicate causing an attack roll against you to automatically miss (1/Short Rest or expend 2nd+ slot)." },
          { lvl: 14, name: "Illusory Reality", source: "PHB '24", desc: "Bonus Action: choose one inanimate, nonmagical object inside your 1st+ level Illusion spell and make it physically real for 1 minute." }
        ]
      }
    }
  };

  // Revised & New 2024 PHB Spells (distinct ruleset: "2024" entries; unchanged PHB '24 spells projected via hydrate2024SpellsFromBase)
  const DND_SPELLS_2024 = [
    // Cantrips (0)
    sp24("Blade Ward", 0, "Abjuration", "Bard, Sorcerer, Warlock, Wizard", "1 Action", "Self", "V, S", "Concentration, up to 1 minute",
      "Whenever a creature makes an attack roll against you before the spell ends, the attacker subtracts 1d4 from the attack roll."),
    sp24("Chill Touch", 0, "Necromancy", "Sorcerer, Warlock, Wizard", "1 Action", "Touch", "V, S", "Instantaneous",
      "Melee spell attack (Touch!): on a hit, target takes 1d10 necrotic damage and can't regain HP until the end of your next turn. Damage increases by 1d10 at 5th (2d10), 11th (3d10), and 17th (4d10) level."),
    sp24("Elementalism", 0, "Transmutation", "Druid, Sorcerer, Warlock, Wizard", "1 Action", "30 ft", "V, S", "Instantaneous",
      "Choose an elemental effect within range: Beckon Air (breeze in 5-ft cube), Beckon Earth (dust/sand/trace), Beckon Fire (cloud of harmless embers/ignite tiny flame), Beckon Water (mist/cup of clean water), or Sculpt Element (shape 1-ft cube of dirt/sand/fire/smoke/mist/water for 1 hour)."),
    sp24("Guidance", 0, "Divination", "Cleric, Druid", "1 Action", "Touch", "V, S", "Concentration, up to 1 minute",
      "Touch a willing creature and choose ONE skill: until the spell ends, the creature adds 1d4 to any ability check using the chosen skill."),
    sp24("Poison Spray", 0, "Necromancy", "Druid, Sorcerer, Warlock, Wizard", "1 Action", "30 ft", "V, S", "Instantaneous",
      "Ranged spell attack (30 ft!): on a hit, deal 1d12 poison damage (2d12 @5, 3d12 @11, 4d12 @17)."),
    sp24("Produce Flame", 0, "Conjuration", "Druid", "1 Bonus Action", "Self", "V, S", "10 minutes",
      "Bonus Action: conjure a harmless flame shedding 20-ft bright and 20-ft dim light. While active, use a Magic Action to hurl it (60 ft) as a ranged spell attack dealing 1d8 fire damage (2d8 @5, 3d8 @11, 4d8 @17)."),
    sp24("Resistance", 0, "Abjuration", "Cleric, Druid", "1 Action", "Touch", "V, S", "Concentration, up to 1 minute",
      "Touch a willing creature and choose one damage type (Acid, Bludgeoning, Cold, Fire, Lightning, Necrotic, Piercing, Poison, Radiant, Slashing, or Thunder): once per turn, reduce damage taken of that type by 1d4."),
    sp24("Shillelagh", 0, "Transmutation", "Druid", "1 Bonus Action", "Self", "V, S, M (mistletoe)", "1 minute",
      "Imbue a club or quarterstaff: use spellcasting ability for attacks/damage, deal Force or normal damage, and damage die scales: 1d8 @1, 1d10 @5, 1d12 @11, 2d6 @17."),
    sp24("Sorcerous Burst", 0, "Evocation", "Sorcerer", "1 Action", "120 ft", "V, S", "Instantaneous",
      "Ranged spell attack: 1d8 Acid, Cold, Fire, Lightning, Poison, Psychic, or Thunder damage (2d8 @5, 3d8 @11, 4d8 @17). Whenever you roll an 8 on a d8, roll an additional d8 and add it (up to your spellcasting modifier extra dice per casting)."),
    sp24("Spare the Dying", 0, "Necromancy", "Cleric, Druid", "1 Action", "15 ft", "V, S", "Instantaneous",
      "Range 15 ft (30 ft @5, 60 ft @11, 120 ft @17): target creature at 0 HP gains the Stable condition (no effect on Undead or Constructs)."),
    sp24("Starry Wisp", 0, "Evocation", "Bard, Druid", "1 Action", "60 ft", "V, S", "Instantaneous",
      "Ranged spell attack: 1d8 radiant damage (2d8 @5, 3d8 @11, 4d8 @17), target sheds 10-ft dim light and can't benefit from the Invisible condition until the end of your next turn."),
    sp24("True Strike", 0, "Divination", "Bard, Sorcerer, Warlock, Wizard", "1 Action", "Self", "S, M (a weapon worth 1+ CP)", "Instantaneous",
      "Make one attack with the weapon used in the casting using your spellcasting ability modifier for attack and damage rolls (can deal Radiant or normal damage). Extra Radiant damage: +1d6 @5, +2d6 @11, +3d6 @17."),
    sp24("Vicious Mockery", 0, "Enchantment", "Bard", "1 Action", "60 ft", "V", "Instantaneous",
      "WIS save or take 1d6 psychic damage (2d6 @5, 3d6 @11, 4d6 @17; upgraded from d4!) and Disadvantage on its next attack roll before the end of its next turn."),

    // Level 1
    sp24("Armor of Agathys", 1, "Abjuration", "Warlock", "1 Bonus Action", "Self", "V, S, M (a shard of blue glass)", "1 hour",
      "Bonus Action: gain 5 Temporary HP. While you have ANY Temporary HP (recharged Temp HP keeps the spell alive!), any creature hitting you within 5 ft takes 5 Cold damage. Upcast: +5 Temp HP and +5 Cold per slot level above 1st."),
    sp24("Chromatic Orb", 1, "Evocation", "Sorcerer, Wizard", "1 Action", "90 ft", "V, S, M (a diamond worth 50+ gp)", "Instantaneous",
      "Ranged spell attack dealing 3d8 Acid, Cold, Fire, Lightning, Poison, or Thunder damage. If you roll the same number on two or more d8s, the orb leaps to another target within 30 ft (max leaps = spell slot level). Upcast: +1d8 per slot above 1st."),
    sp24("Cure Wounds", 1, "Abjuration", "Artificer, Bard, Cleric, Druid, Paladin, Ranger", "1 Action", "Touch", "V, S", "Instantaneous",
      "Restore 2d8 + spellcasting ability modifier HP to a creature you touch (now Abjuration, doubled base dice, works on all creatures including constructs/undead!). At Higher Levels: +2d8 per slot level above 1st."),
    sp24("Divine Smite", 1, "Evocation", "Paladin", "1 Bonus Action", "Self", "V", "Instantaneous",
      "Bonus Action (immediately after hitting with a melee weapon or Unarmed Strike): deal +2d8 radiant damage (+1d8 extra if target is a Fiend or Undead). At Higher Levels: +1d8 per slot level above 1st."),
    sp24("Healing Word", 1, "Abjuration", "Bard, Cleric, Druid", "1 Bonus Action", "60 ft", "V", "Instantaneous",
      "A creature of your choice you can see within range regains 2d4 + spellcasting ability modifier HP (Abjuration; doubled base dice!). At Higher Levels: +2d4 per slot level above 1st."),
    sp24("Heroism", 1, "Enchantment", "Bard, Paladin", "1 Action", "Touch", "V, S", "Concentration, up to 1 minute",
      "Touch a willing creature: Immunity to Frightened and gain Temp HP equal to your spellcasting modifier at the start of each of its turns. Upcast: +1 creature per slot above 1st."),
    sp24("Hunter's Mark", 1, "Divination", "Ranger", "1 Bonus Action", "90 ft", "V", "Concentration, up to 1 hour",
      "Mark one creature you can see: deal an extra 1d6 Force damage (upgraded to Force!) whenever you hit it with an attack roll; Advantage on Perception & Survival checks to find it. Upcast: 8 hours (3rd–4th slot), 24 hours (5th+ slot)."),
    sp24("Searing Smite", 1, "Evocation", "Paladin", "1 Bonus Action", "Self", "V", "1 minute",
      "Bonus Action on hit (NO Concentration!): deal +1d6 fire damage, and target takes 1d6 fire damage at the start of each of its turns before rolling a CON save at the end of its turn to end the spell. Upcast: +1d6 initial & ongoing damage per slot above 1st."),
    sp24("Sleep", 1, "Enchantment", "Bard, Sorcerer, Wizard", "1 Action", "60 ft", "V, S, M (a pinch of sand or rose petals)", "Concentration, up to 1 minute",
      "5-ft-radius Sphere (no HP pool limit!): WIS save or gain Incapacitated until the end of its next turn; at that turn's end, repeat WIS save or gain Unconscious until spell ends, it takes damage, or an ally shakes it awake. Fails on Undead or Exhaustion/Unconscious-immune targets."),
    sp24("Tasha's Hideous Laughter", 1, "Enchantment", "Bard, Warlock, Wizard", "1 Action", "30 ft", "V, S, M (a tart and a feather)", "Concentration, up to 1 minute",
      "Target makes WIS save (no INT > 4 floor!) or falls Prone and has the Incapacitated condition, repeating save at end of each turn and on damage (with Advantage). Upcast: +1 target per slot above 1st."),
    sp24("Thunderous Smite", 1, "Evocation", "Paladin", "1 Bonus Action", "Self", "V", "Instantaneous",
      "Bonus Action on hit (NO Concentration!): deal +2d6 thunder damage, emit a 300-ft audible boom, and force a STR save or push target 10 ft away and knock it Prone. Upcast: +1d6 per slot above 1st."),
    sp24("Witch Bolt", 1, "Evocation", "Sorcerer, Warlock, Wizard", "1 Action", "60 ft", "V, S, M (a twig struck by lightning)", "Concentration, up to 1 minute",
      "Ranged spell attack (60 ft!): deal 2d12 lightning damage on a hit. Whether the initial attack hits or misses, a sustained arc links you to the target; as a Bonus Action on subsequent turns, deal 1d12 lightning automatically (ends if target leaves 60 ft or gains Total Cover). At Higher Levels: +1d12 initial damage per slot above 1st."),
    sp24("Wrathful Smite", 1, "Necromancy", "Paladin", "1 Bonus Action", "Self", "V", "1 minute",
      "Bonus Action on hit (NO Concentration!): deal +1d6 necrotic damage, and target makes a WIS save or has the Frightened condition until the spell ends (repeats WIS save at end of each turn). Upcast: +1d6 per slot above 1st."),

    // Level 2
    sp24("Aid", 2, "Abjuration", "Artificer, Bard, Cleric, Druid, Paladin, Ranger", "1 Action", "30 ft", "V, S, M (a strip of white cloth)", "8 hours",
      "Up to 3 creatures within range increase both their HP maximum and current HP by 5 (+5 per slot above 2nd)."),
    sp24("Barkskin", 2, "Transmutation", "Druid, Ranger", "1 Bonus Action", "Touch", "V, S, M (a handful of bark)", "1 hour",
      "Bonus Action (NO Concentration!): touch a willing creature so its AC becomes 17 if its AC is lower than 17."),
    sp24("Find Steed", 2, "Conjuration", "Paladin", "1 Action", "30 ft", "V, S", "Instantaneous",
      "Summon an Otherworldly Steed (Celestial, Fey, or Fiend; AC = 10 + spell level; HP scales; 60 ft Fly speed when cast with 4th+ slot) that acts on your turn and grants a 1/LR Healing/Fey Step/Fell Glare bonus action."),
    sp24("Lesser Restoration", 2, "Abjuration", "Artificer, Bard, Cleric, Druid, Paladin, Ranger", "1 Bonus Action", "Touch", "V, S", "Instantaneous",
      "Bonus Action: touch a creature to end Blinded, Deafened, Paralyzed, or Poisoned."),
    sp24("Magic Weapon", 2, "Transmutation", "Artificer, Paladin, Ranger, Sorcerer, Wizard", "1 Bonus Action", "Touch", "V, S", "1 hour",
      "Bonus Action (NO Concentration!): touch a nonmagical weapon; it becomes a +1 magic weapon (+2 @3rd/4th, +3 @6th+!)."),
    sp24("Prayer of Healing", 2, "Abjuration", "Cleric, Paladin", "10 Minutes", "30 ft", "V", "Instantaneous",
      "Up to 5 willing creatures gain the full benefits of a Short Rest (once per Long Rest per creature) and also regain +2d8 HP (+1d8 per slot above 2nd)."),
    sp24("Shining Smite", 2, "Transmutation", "Paladin", "1 Bonus Action", "Self", "V", "Concentration, up to 1 minute",
      "Bonus Action on hit: deal +2d6 radiant damage; target sheds 5-ft bright light, attack rolls against it have Advantage, and it can't benefit from the Invisible condition. Upcast: +1d6 per slot above 2nd."),
    sp24("Spiritual Weapon", 2, "Evocation", "Cleric", "1 Bonus Action", "60 ft", "V, S", "Concentration, up to 1 minute",
      "Summon a floating spectral weapon for 1 min (requires Concentration in 2024!). Bonus Action melee spell attack deals 1d8 + spellcasting mod force damage (+1d8 per slot above 2nd!)."),

    // Level 3
    sp24("Aura of Vitality", 3, "Abjuration", "Cleric, Druid, Paladin", "1 Action", "Self", "V", "Concentration, up to 1 minute",
      "30-ft Emanation: as a Bonus Action on subsequent turns, heal one creature in the Emanation for 2d6 HP."),
    sp24("Blinding Smite", 3, "Evocation", "Paladin", "1 Bonus Action", "Self", "V", "1 minute",
      "Bonus Action on hit (NO Concentration!): deal +3d8 radiant damage and Blind target until it succeeds on a CON save at the end of each of its turns. Upcast: +1d8 per slot above 3rd."),
    sp24("Conjure Animals", 3, "Conjuration", "Druid, Ranger", "1 Action", "60 ft", "V, S", "Concentration, up to 10 minutes",
      "Conjure a Large pack of intangible spectral beasts that fills a 10-ft space (movable 30 ft/turn): hostile creatures entering or ending turns within 10 ft make a DEX save or take 3d10 slashing damage (+1d10 per slot above 3rd). Allies within 10 ft gain Advantage on STR saves."),
    sp24("Conjure Barrage", 3, "Conjuration", "Ranger", "1 Action", "Self (60-ft cone)", "V, S, M (a melee or ranged weapon worth 1+ CP)", "Instantaneous",
      "Create a 60-ft cone of spectral weapons: each chosen creature makes a DEX save, taking 5d8 Force damage (half on success). Upcast: +1d8 per slot above 3rd."),
    sp24("Counterspell", 3, "Abjuration", "Sorcerer, Warlock, Wizard", "1 Reaction", "60 ft", "S", "Instantaneous",
      "Reaction when a visible creature within 60 ft casts a spell (no auto-fail on <=3rd!): target makes a CON saving throw; on a fail the spell dissipates with NO effect and any spell slot expended to cast it is NOT expended (Action/Bonus/Reaction is still used)."),
    sp24("Daylight", 3, "Evocation", "Cleric, Druid, Paladin, Ranger, Sorcerer", "1 Action", "60 ft", "V, S", "1 hour",
      "Create a 60-ft bright / 60-ft dim sphere of SUNLIGHT (triggers Sunlight Sensitivity/Hypersensitivity and dispels darkness <=3rd level)."),
    sp24("Spirit Guardians", 3, "Conjuration", "Cleric", "1 Action", "Self", "V, S, M (a prayer scroll)", "Concentration, up to 10 minutes",
      "15-ft Emanation: enemies have Speed halved inside; once per turn when the Emanation enters an enemy's space or an enemy enters/ends its turn inside, WIS save or take 3d8 radiant (or necrotic) damage (half on success). Upcast: +1d8 per slot above 3rd."),

    // Level 4
    sp24("Conjure Minor Elementals", 4, "Conjuration", "Druid, Wizard", "1 Action", "Self", "V, S", "Concentration, up to 10 minutes",
      "15-ft Emanation (10 min): difficult terrain for enemies, and every attack you make against a creature within 15 ft deals an extra +2d8 Acid, Cold, Fire, or Lightning damage. Upcast: +1d8 per slot above 4th (PHB '24)."),
    sp24("Conjure Woodland Beings", 4, "Conjuration", "Druid, Ranger", "1 Action", "Self", "V, S", "Concentration, up to 10 minutes",
      "10-ft Emanation: you can take Disengage as a Bonus Action, and enemies entering or ending their turn in the Emanation make a WIS save or take 5d8 force damage (half on success). Upcast: +1d8 per slot above 4th."),
    sp24("Fount of Moonlight", 4, "Evocation", "Bard, Druid", "1 Action", "Self", "V, S", "Concentration, up to 10 minutes",
      "Shed 20/20 ft moonlight, gain Radiant Resistance, deal +2d6 radiant damage on melee attacks, and Reaction when damaged by a creature within 60 ft to force a CON save or Blind it until your next turn."),
    sp24("Polymorph", 4, "Transmutation", "Bard, Druid, Sorcerer, Wizard", "1 Action", "60 ft", "V, S, M (a caterpillar cocoon)", "Concentration, up to 1 hour",
      "Transform a target (WIS save if unwilling) into a Beast of CR <= level/CR, gaining Temporary HP equal to the Beast's HP (reverts cleanly when Temp HP reach 0!)."),
    sp24("Staggering Smite", 4, "Enchantment", "Paladin", "1 Bonus Action", "Self", "V", "Instantaneous",
      "Bonus Action on hit (NO Concentration!): deal +4d6 psychic damage and force WIS save or target is Stunned until end of its next turn. Upcast: +1d6 per slot above 4th."),
    sp24("Summon Dragon", 4, "Conjuration", "Wizard", "1 Action", "60 ft", "V, S, M (an object with a dragon image worth 500+ gp)", "Concentration, up to 1 hour",
      "Call forth a Large Dragon Spirit (Chromatic, Metallic, or Gem) with Multiattack, Rend, Breath Weapon, and shared Elemental Resistance.", { c: true }),

    // Level 5
    sp24("Banishing Smite", 5, "Conjuration", "Paladin", "1 Bonus Action", "Self", "V", "Concentration, up to 1 minute",
      "Bonus Action on hit: deal +5d10 force damage; if this drops target to 50 HP or fewer, it must succeed on a CHA save or be banished for 1 minute (Incapacitated on Demiplane, or sent to home plane if native elsewhere)."),
    sp24("Circle of Power", 5, "Abjuration", "Cleric, Paladin, Wizard", "1 Action", "Self", "V", "Concentration, up to 1 minute",
      "30-ft Emanation (available to Cleric, Paladin, and Wizard in 2024!): allies have Advantage on saves vs spells/magical effects and take 0 damage on successful half-damage saves."),
    sp24("Conjure Elemental", 5, "Conjuration", "Druid, Wizard", "1 Action", "60 ft", "V, S", "Concentration, up to 10 minutes",
      "Conjure an intangible Large Elemental spirit for 10 min (1 Action cast time!): force DEX save vs 8d8 elemental damage + Restrained when an enemy enters within 10 ft or starts its turn inside. Upcast: +1d8 per slot above 5th."),
    sp24("Conjure Volley", 5, "Conjuration", "Ranger", "1 Action", "150 ft", "V, S, M (a melee or ranged weapon worth 1+ CP)", "Instantaneous",
      "40-ft radius, 20-ft high cylinder: chosen creatures make DEX save or take 8d8 force damage (half on success). Upcast: +1d8 per slot above 5th."),
    sp24("Jallarzi's Storm of Radiance", 5, "Evocation", "Warlock, Wizard", "1 Action", "120 ft", "V, S, M (a pinch of phosphorus)", "Concentration, up to 1 minute",
      "10-ft-radius, 40-ft-high cylinder: creatures inside are Blinded & Deafened and can't cast spells with V components; take 2d10 radiant + 2d10 thunder on CON save (half on success). Upcast: +1d10 radiant + +1d10 thunder per slot above 5th."),
    sp24("Steel Wind Strike", 5, "Conjuration", "Ranger, Wizard", "1 Action", "30 ft", "S, M (a melee weapon worth 1+ sp)", "Instantaneous",
      "Make melee spell attacks against up to 5 creatures within 30 ft (6d10 force each on hit), then teleport within 5 ft of one target."),
    sp24("Yolande's Regal Presence", 5, "Enchantment", "Bard, Wizard", "1 Action", "Self", "V, S, M (a miniature tiara)", "Concentration, up to 1 minute",
      "10-ft Emanation: enemies entering or targeted by you moving into their space make a WIS save or take 4d6 psychic damage and fall Prone (half damage on success)."),

    // Levels 6-9
    sp24("Conjure Fey", 6, "Conjuration", "Druid", "1 Action", "60 ft", "V, S", "Concentration, up to 10 minutes",
      "Conjure a Medium Fey spirit (1 Action cast time!) making a melee spell attack for 3d12 + spellcasting mod psychic damage + Frightened (until start of your next turn), repeatable via Bonus Action. Upcast: +1d12 per slot above 6th."),
    sp24("Globe of Invulnerability", 6, "Abjuration", "Sorcerer, Wizard", "1 Action", "Self", "V, S, M (a glass bead)", "Concentration, up to 1 minute",
      "10-ft Emanation: any spell of 5th level or lower cast from outside the Emanation can't affect creatures or objects inside it. Upcast: blocks +1 spell level per slot above 6th."),
    sp24("Power Word Fortify", 7, "Enchantment", "Bard, Cleric", "1 Action", "60 ft", "V", "Instantaneous",
      "Fortify up to 6 creatures you can see within 60 ft, distributing 120 Temporary HP divided as you choose among them."),
    sp24("Conjure Celestial", 7, "Conjuration", "Cleric", "1 Action", "90 ft", "V, S", "Concentration, up to 10 minutes",
      "10-ft-radius, 40-ft-high radiant cylinder (1 Action!): heals allies 4d12 + spellcasting mod OR damages enemies on a DEX save for 6d12 radiant damage (half on success); movable 30 ft/turn. Upcast: +1d12 per slot above 7th."),
    sp24("Befuddlement", 8, "Enchantment", "Bard, Druid, Warlock, Wizard", "1 Action", "150 ft", "V, S, M (a handful of clay, crystal, glass, or mineral spheres)", "Instantaneous",
      "Blast a creature's mind: 10d12 psychic damage and on a failed INT save the target can't cast spells or take the Magic action (repeats save every 30 days). On success, half damage only."),
    sp24("Power Word Heal", 9, "Enchantment", "Bard, Cleric", "1 Action", "60 ft", "V", "Instantaneous",
      "Range 60 ft (upgraded from Touch!): target regains ALL HP and removes Charmed, Frightened, Paralyzed, Poisoned, and Stunned; if Prone, can use Reaction to stand."),
    sp24("Power Word Kill", 9, "Enchantment", "Bard, Sorcerer, Warlock, Wizard", "1 Action", "60 ft", "V", "Instantaneous",
      "Utter a word of power: if the creature within 60 ft has 100 HP or fewer, it dies immediately; if it has more than 100 HP, it still takes 12d12 psychic damage!"),
    sp24("Wish", 9, "Conjuration", "Sorcerer, Wizard", "1 Action", "Self", "V", "Instantaneous",
      "Duplicate any 8th-level or lower spell with 0 component cost, OR reshape reality (non-duplication incurs 1d10 necrotic per spell level on casts, STR drops to 3 for 2d4 days, and 33% chance to never cast Wish again; 1/1000 stress rules apply).")
  ];

  function hydrate2024SpellsFromBase(base2014Spells) {
    if (!Array.isArray(base2014Spells)) return DND_SPELLS_2024;
    const existing = new Set(DND_SPELLS_2024.map((s) => (s.name || "").toLowerCase()));
    base2014Spells.forEach((sp) => {
      const name = (sp?.name || "").trim();
      if (!name || existing.has(name.toLowerCase())) return;
      existing.add(name.toLowerCase());
      DND_SPELLS_2024.push({
        name,
        level: typeof sp.level === "number" ? sp.level : (parseInt(String(sp.levelTag || "").replace(/\D+/g, ""), 10) || 0),
        levelTag: sp.levelTag || (sp.level === 0 ? "Cantrip" : `Level ${sp.level || 1}`),
        schoolTag: sp.schoolTag || "",
        classesTag: sp.classesTag || "",
        casting_time: sp.casting_time || "1 Action",
        range: sp.range || "30 ft",
        components: sp.components || "",
        duration: sp.duration || "Instantaneous",
        concentration: typeof sp.concentration === "boolean" ? sp.concentration : /^concentration/i.test(sp.duration || ""),
        ritual: Boolean(sp.ritual),
        ruleset: "2024",
        source: "PHB '24",
        desc: sp.desc || ""
      });
    });
    return DND_SPELLS_2024;
  }

  // =========================================================================
  // 2024 PHB SPECIES (10 Official Species — zero ASI from Species, unbundled traits)
  // =========================================================================
  const DND_SPECIES_2024 = {
    Aasimar: {
      size: "Medium or Small",
      speed: 30,
      vision: "Darkvision 60 ft",
      languages: "Common + 1 language",
      traits: [
        { name: "Celestial Resistance", desc: "Resistance to Necrotic damage and Radiant damage." },
        { name: "Darkvision", desc: "See in dim light within 60 ft as bright light and darkness as dim light." },
        { name: "Healing Hands", maxUses: 1, usesFormula: "pb", restType: "long", desc: "Magic action: touch a creature to heal a number of d4s equal to your Proficiency Bonus (1/Long Rest)." },
        { name: "Light Bearer", desc: "You know the Light cantrip (Charisma is your spellcasting ability for it)." },
        { name: "Celestial Revelation", maxUses: 1, restType: "long", desc: "At Level 3 (Bonus Action, 1 min, 1/LR): choose Heavenly Wings (Fly speed = Speed), Inner Radiance (10-ft bright light + PB radiant aura dmg), or Necrotic Shroud (CHA save Frightened + PB necrotic hit)." }
      ],
      innateSpells: [{ lvl: 1, name: "Light" }]
    },
    Dragonborn: {
      size: "Medium",
      speed: 30,
      vision: "Darkvision 60 ft",
      languages: "Common + Draconic",
      lineages: ["Black (Acid)", "Blue (Lightning)", "Brass (Fire)", "Bronze (Lightning)", "Copper (Acid)", "Gold (Fire)", "Green (Poison)", "Red (Fire)", "Silver (Cold)", "White (Cold)"],
      traits: [
        { name: "Draconic Ancestry", desc: "Choose a Chromatic or Metallic dragon lineage determining your Breath Weapon and Damage Resistance elemental type." },
        { name: "Breath Weapon", maxUses: 1, usesFormula: "pb", restType: "long", desc: "Replace one Attack action attack: exhale a 15-ft Cone or 30-ft Line (5 ft wide); DEX save DC 8 + CON mod + PB or take 1d10 damage (2d10 @5, 3d10 @11, 4d10 @17, half on save; PB uses/Long Rest)." },
        { name: "Damage Resistance", desc: "Resistance to the damage type associated with your Draconic Ancestry." },
        { name: "Darkvision", desc: "Darkvision out to 60 ft." },
        { name: "Draconic Flight", maxUses: 1, restType: "long", desc: "At Level 5 (Bonus Action, 10 min, 1/LR): sprout spectral wings gaining a Fly Speed equal to your Speed." }
      ]
    },
    Dwarf: {
      size: "Medium",
      speed: 30,
      vision: "Darkvision 120 ft",
      languages: "Common + Dwarvish",
      traits: [
        { name: "Darkvision", desc: "Darkvision out to 120 ft." },
        { name: "Dwarven Resilience", desc: "Resistance to Poison damage and Advantage on saving throws to avoid or end the Poisoned condition." },
        { name: "Dwarven Toughness", desc: "Your Hit Point maximum increases by 1, and it increases by 1 again whenever you gain a level." },
        { name: "Stonecunning", maxUses: 1, usesFormula: "pb", restType: "long", desc: "Bonus Action: gain Tremorsense out to 60 ft for 10 minutes while touching stone surfaces (PB uses/Long Rest)." }
      ]
    },
    Elf: {
      size: "Medium",
      speed: 30,
      vision: "Darkvision 60 ft (Drow 120 ft)",
      languages: "Common + Elvish",
      lineages: ["Drow", "High Elf", "Wood Elf"],
      lineageDetails: {
        Drow: {
          vision: "Darkvision 120 ft",
          traits: [{ name: "Drow Lineage", desc: "Darkvision increases to 120 ft; learn Dancing Lights (@1), Faerie Fire (@3), and Darkness (@5)." }],
          innateSpells: [{ lvl: 1, name: "Dancing Lights" }, { lvl: 3, name: "Faerie Fire" }, { lvl: 5, name: "Darkness" }]
        },
        "High Elf": {
          traits: [{ name: "High Elf Lineage", desc: "Learn Prestidigitation (swappable after a Long Rest), Detect Magic (@3), and Misty Step (@5)." }],
          innateSpells: [{ lvl: 1, name: "Prestidigitation" }, { lvl: 3, name: "Detect Magic" }, { lvl: 5, name: "Misty Step" }]
        },
        "Wood Elf": {
          speed: 35,
          traits: [{ name: "Wood Elf Lineage", desc: "Base Speed increases to 35 ft; learn Druidcraft (@1), Longstrider (@3), and Pass without Trace (@5)." }],
          innateSpells: [{ lvl: 1, name: "Druidcraft" }, { lvl: 3, name: "Longstrider" }, { lvl: 5, name: "Pass without Trace" }]
        }
      },
      traits: [
        { name: "Darkvision", desc: "Darkvision out to 60 ft (120 ft for Drow)." },
        { name: "Elven Lineage", desc: "Choose Drow, High Elf, or Wood Elf for lineage traits and INT/WIS/CHA innate spellcasting (1/LR free or via slots)." },
        { name: "Fey Ancestry", desc: "Advantage on saving throws to avoid or end the Charmed condition." },
        { name: "Keen Senses", desc: "Proficiency in Insight, Perception, or Survival." },
        { name: "Trance", desc: "You don't need to sleep and magic can't put you to sleep; complete a Long Rest in 4 hours of meditative trance." }
      ]
    },
    Gnome: {
      size: "Small",
      speed: 30,
      vision: "Darkvision 60 ft",
      languages: "Common + Gnomish",
      lineages: ["Forest Gnome", "Rock Gnome"],
      lineageDetails: {
        "Forest Gnome": {
          traits: [{ name: "Forest Gnome Lineage", desc: "Know Minor Illusion; always have Speak with Animals prepared (PB free castings/LR)." }],
          innateSpells: [{ lvl: 1, name: "Minor Illusion" }, { lvl: 1, name: "Speak with Animals" }]
        },
        "Rock Gnome": {
          traits: [{ name: "Rock Gnome Lineage", desc: "Know Mending and Prestidigitation; create Tiny clockwork devices (10 min, 10 gp)." }],
          innateSpells: [{ lvl: 1, name: "Mending" }, { lvl: 1, name: "Prestidigitation" }]
        }
      },
      traits: [
        { name: "Darkvision", desc: "Darkvision out to 60 ft." },
        { name: "Gnomish Cunning", desc: "Advantage on Intelligence, Wisdom, and Charisma saving throws." },
        { name: "Gnomish Lineage", desc: "Choose Forest Gnome or Rock Gnome (choose INT, WIS, or CHA for lineage spellcasting)." }
      ]
    },
    Goliath: {
      size: "Medium",
      speed: 35,
      vision: "Normal Vision",
      languages: "Common + Giant",
      lineages: ["Cloud's Jaunt", "Fire's Burn", "Frost's Chill", "Hill's Tumble", "Stone's Endurance", "Storm's Thunder"],
      traits: [
        { name: "Giant Ancestry", maxUses: 1, usesFormula: "pb", restType: "long", desc: "Gain a supernatural Giant boon (Cloud teleport 30 ft, Fire +1d10 fire, Frost +1d6 cold & -10 ft speed, Hill knock Prone, Stone reduce 1d12+CON damage, or Storm Reaction 1d8 thunder; PB/Long Rest)." },
        { name: "Large Form", maxUses: 1, restType: "long", desc: "At Level 5 (Bonus Action, 10 min, 1/LR): become Large if room allows, gaining Advantage on STR checks and +10 ft Speed." },
        { name: "Powerful Build", desc: "Advantage on saves to end Grappled, and count as one size larger when determining carrying capacity." }
      ]
    },
    Halfling: {
      size: "Small",
      speed: 30,
      vision: "Normal Vision",
      languages: "Common + Halfling",
      traits: [
        { name: "Brave", desc: "Advantage on saving throws to avoid or end the Frightened condition." },
        { name: "Halfling Nimbleness", desc: "You can move through the space of any creature that is of a size larger than yours." },
        { name: "Luck", desc: "When you roll a 1 on the d20 of a D20 Test, you can reroll the die and must use the new roll." },
        { name: "Naturally Stealthy", desc: "You can take the Hide action even when you are obscured only by a creature that is at least one size larger than you." }
      ]
    },
    Human: {
      size: "Medium or Small",
      speed: 30,
      vision: "Normal Vision",
      languages: "Common + 2 languages",
      traits: [
        { name: "Resourceful", desc: "You gain Heroic Inspiration whenever you finish a Long Rest." },
        { name: "Skillful", desc: "You gain proficiency in one skill of your choice." },
        { name: "Versatile", desc: "You gain an extra Origin Feat of your choice." }
      ]
    },
    Orc: {
      size: "Medium",
      speed: 30,
      vision: "Darkvision 120 ft",
      languages: "Common + Orcish",
      traits: [
        { name: "Adrenaline Rush", maxUses: 1, usesFormula: "pb", restType: "short", desc: "Bonus Action: take the Dash action and gain Temporary HP equal to your Proficiency Bonus (PB uses/Short or Long Rest)." },
        { name: "Darkvision", desc: "Darkvision out to 120 ft." },
        { name: "Relentless Endurance", maxUses: 1, restType: "long", desc: "When you are reduced to 0 HP but not killed outright, drop to 1 HP instead (1/Long Rest)." }
      ]
    },
    Tiefling: {
      size: "Medium or Small",
      speed: 30,
      vision: "Darkvision 60 ft",
      languages: "Common + Infernal",
      lineages: ["Abyssal", "Chthonic", "Infernal"],
      lineageDetails: {
        Abyssal: {
          traits: [{ name: "Abyssal Legacy", desc: "Poison Resistance; learn Poison Spray (@1), Ray of Sickness (@3), Hold Person (@5)." }],
          innateSpells: [{ lvl: 1, name: "Poison Spray" }, { lvl: 3, name: "Ray of Sickness" }, { lvl: 5, name: "Hold Person" }]
        },
        Chthonic: {
          traits: [{ name: "Chthonic Legacy", desc: "Necrotic Resistance; learn Chill Touch (@1), False Life (@3), Ray of Enfeeblement (@5)." }],
          innateSpells: [{ lvl: 1, name: "Chill Touch" }, { lvl: 3, name: "False Life" }, { lvl: 5, name: "Ray of Enfeeblement" }]
        },
        Infernal: {
          traits: [{ name: "Infernal Legacy", desc: "Fire Resistance; learn Fire Bolt (@1), Hellish Rebuke (@3), Darkness (@5)." }],
          innateSpells: [{ lvl: 1, name: "Fire Bolt" }, { lvl: 3, name: "Hellish Rebuke" }, { lvl: 5, name: "Darkness" }]
        }
      },
      traits: [
        { name: "Darkvision", desc: "Darkvision out to 60 ft." },
        { name: "Fiendish Legacy", desc: "Choose Abyssal (Poison), Chthonic (Necrotic), or Infernal (Fire) for Damage Resistance and 1st/3rd/5th innate spells." },
        { name: "Otherworldly Presence", desc: "You know the Thaumaturgy cantrip (using the same spellcasting ability as your Fiendish Legacy)." }
      ],
      innateSpells: [{ lvl: 1, name: "Thaumaturgy" }]
    }
  };

  // =========================================================================
  // 2024 PHB BACKGROUNDS (All 16 Backgrounds — 3 ASI Options, 2 Skills, 1 Tool, 1 Origin Feat)
  // =========================================================================
  const DND_BACKGROUNDS_2024 = {
    Acolyte: { asiOptions: ["int", "wis", "cha"], skills: ["Insight", "Religion"], tool: "Calligrapher's Supplies", originFeat: "Magic Initiate (Cleric)", gear: "Calligrapher's Supplies, Book (prayers), Holy Symbol, Parchment (10), Robe, 8 GP", gp: 8, desc: "Devoted temple attendant: Cleric Magic Initiate spells, Insight, Religion, and Calligrapher's Supplies." },
    Artisan: { asiOptions: ["str", "dex", "int"], skills: ["Investigation", "Persuasion"], tool: "Artisan's Tools (one type)", originFeat: "Crafter", gear: "Artisan's Tools, Pouches (2), Traveler's Clothes, 32 GP", gp: 32, desc: "Skilled guild maker: 20% trade discounts, rapid nonmagical crafting, Investigation, and Persuasion." },
    Charlatan: { asiOptions: ["dex", "con", "cha"], skills: ["Deception", "Sleight of Hand"], tool: "Forgery Kit", originFeat: "Skilled", gear: "Forgery Kit, Costume, Fine Clothes, 15 GP", gp: 15, desc: "Confidence artist and impersonator: Forgery Kit expertise, 3 extra skills/tools via Skilled, and Deception." },
    Criminal: { asiOptions: ["dex", "con", "int"], skills: ["Sleight of Hand", "Stealth"], tool: "Thieves' Tools", originFeat: "Alert", gear: "2 Daggers, Thieves' Tools, Crowbar, Pouches (2), Traveler's Clothes, 16 GP", gp: 16, desc: "Underworld operative: Alert (+PB Initiative + swap Initiative), Thieves' Tools, Sleight of Hand, and Stealth." },
    Entertainer: { asiOptions: ["str", "dex", "cha"], skills: ["Acrobatics", "Performance"], tool: "Musical Instrument (one type)", originFeat: "Musician", gear: "Musical Instrument, Costumes (2), Mirror, Perfume, Traveler's Clothes, 11 GP", gp: 11, desc: "Traveling performer: Musician grants Heroic Inspiration to allies after a rest, plus Acrobatics and Performance." },
    Farmer: { asiOptions: ["str", "con", "wis"], skills: ["Animal Handling", "Nature"], tool: "Carpenter's Tools", originFeat: "Tough", gear: "Sickle, Carpenter's Tools, Healer's Kit, Iron Pot, Shovel, Traveler's Clothes, 30 GP", gp: 30, desc: "Hardy agricultural laborer: Tough (+2 HP per level), Carpenter's Tools, Animal Handling, and Nature." },
    Guard: { asiOptions: ["str", "int", "wis"], skills: ["Athletics", "Perception"], tool: "Gaming Set (one type)", originFeat: "Alert", gear: "Spear, Light Crossbow (20 Bolts), Quiver, Gaming Set, Hooded Lantern, Manacles, Traveler's Clothes, 12 GP", gp: 12, desc: "Trained sentry and watchman: Alert Initiative edge, Gaming Set, Athletics, and Perception." },
    Guide: { asiOptions: ["dex", "con", "wis"], skills: ["Stealth", "Survival"], tool: "Cartographer's Tools", originFeat: "Magic Initiate (Druid)", gear: "Shortbow (20 Arrows), Quiver, Cartographer's Tools, Bedroll, Tent, Traveler's Clothes, 3 GP", gp: 3, desc: "Wilderness pathfinder: Druid Magic Initiate, Cartographer's Tools, Stealth, and Survival." },
    Hermit: { asiOptions: ["con", "wis", "cha"], skills: ["Medicine", "Religion"], tool: "Herbalism Kit", originFeat: "Healer", gear: "Quarterstaff, Herbalism Kit, Bedroll, Book (philosophy), Lamp, Oil (3), Traveler's Clothes, 16 GP", gp: 16, desc: "Solitary ascetic: Healer Kit battle healing & 1-rerolls, Herbalism Kit, Medicine, and Religion." },
    Merchant: { asiOptions: ["con", "int", "cha"], skills: ["Animal Handling", "Persuasion"], tool: "Navigator's Tools", originFeat: "Lucky", gear: "Navigator's Tools, Pouches (2), Traveler's Clothes, 22 GP", gp: 22, desc: "Caravan trader: Lucky Fortune Points (PB/LR), Navigator's Tools, Animal Handling, and Persuasion." },
    Noble: { asiOptions: ["str", "int", "cha"], skills: ["History", "Persuasion"], tool: "Gaming Set (one type)", originFeat: "Skilled", gear: "Gaming Set, Fine Clothes, Perfume, 29 GP", gp: 29, desc: "Aristocratic scion: 3 extra skills/tools via Skilled, Gaming Set, History, and Persuasion." },
    Sage: { asiOptions: ["con", "int", "wis"], skills: ["Arcana", "History"], tool: "Calligrapher's Supplies", originFeat: "Magic Initiate (Wizard)", gear: "Quarterstaff, Calligrapher's Supplies, Book (history), Parchment (8), Robe, 8 GP", gp: 8, desc: "Scholarly researcher: Wizard Magic Initiate, Calligrapher's Supplies, Arcana, and History." },
    Sailor: { asiOptions: ["str", "dex", "wis"], skills: ["Acrobatics", "Perception"], tool: "Navigator's Tools", originFeat: "Tavern Brawler", gear: "Dagger, Navigator's Tools, Rope, Traveler's Clothes, 20 GP", gp: 20, desc: "Seasoned mariner: Tavern Brawler (1d4+STR unarmed, improvised weapons, push 5 ft), Acrobatics, and Perception." },
    Scribe: { asiOptions: ["dex", "int", "wis"], skills: ["Investigation", "Perception"], tool: "Calligrapher's Supplies", originFeat: "Skilled", gear: "Calligrapher's Supplies, Fine Clothes, Lamp, Oil (3), Parchment (12), 23 GP", gp: 23, desc: "Document copyist and archivist: 3 extra skills/tools via Skilled, Investigation, and Perception." },
    Soldier: { asiOptions: ["str", "dex", "con"], skills: ["Athletics", "Intimidation"], tool: "Gaming Set (one type)", originFeat: "Savage Attacker", gear: "Spear, Shortbow (20 Arrows), Quiver, Gaming Set, Healer's Kit, Traveler's Clothes, 14 GP", gp: 14, desc: "Disciplined campaigner: Savage Attacker weapon damage rerolls, Athletics, Intimidation, and Gaming Set." },
    Wayfarer: { asiOptions: ["dex", "wis", "cha"], skills: ["Insight", "Stealth"], tool: "Thieves' Tools", originFeat: "Lucky", gear: "2 Daggers, Thieves' Tools, Gaming Set, Bedroll, Pouches (2), Traveler's Clothes, 16 GP", gp: 16, desc: "Street survivor: Lucky Fortune Points, Thieves' Tools, Insight, and Stealth." }
  };

  // =========================================================================
  // 2024 PHB FEATS (Origin, Fighting Style, Key General Lv4+, and All 12 Epic Boons Lv19+)
  // =========================================================================
  const DND_FEATS_2024 = [
    // Origin Feats (Lv 1+)
    { name: "Alert (2024)", category: "Origin", prereq: "None", ruleset: "2024", source: "PHB '24",
      desc: "Initiative Proficiency: Add your Proficiency Bonus to Initiative rolls. Initiative Swap: Immediately after rolling Initiative, you can swap your Initiative with one willing ally in the same combat (provided neither is Incapacitated)." },
    { name: "Crafter (2024)", category: "Origin", prereq: "None", ruleset: "2024", source: "PHB '24",
      desc: "Tool Proficiency: Gain proficiency with three different Artisan's Tools. Discount: Buy nonmagical items for 20% off. Fast Crafting: Craft simple gear (ladder, torch, club, shield, rope, pouch, grappling hook) during a Long Rest; items last until your next Long Rest." },
    { name: "Healer (2024)", category: "Origin", prereq: "None", ruleset: "2024", source: "PHB '24",
      desc: "Battle Medic: Spend a Utilize action and 1 Healer's Kit use to let a creature within 5 ft spend one Hit Point Die and regain HP = roll + your Proficiency Bonus. Healing Rerolls: Whenever you roll a die to restore HP with a spell or Battle Medic, reroll any 1 once." },
    { name: "Lucky (2024)", category: "Origin", prereq: "None", maxUses: 2, usesFormula: "pb", restType: "long", ruleset: "2024", source: "PHB '24",
      desc: "Luck Points = Proficiency Bonus (regain all on Long Rest). Advantage: Spend 1 Luck Point to give yourself Advantage on a D20 Test. Disadvantage: Spend 1 Luck Point when a creature rolls an attack roll against you to impose Disadvantage on that roll." },
    { name: "Magic Initiate (Cleric) (2024)", category: "Origin", prereq: "None", ruleset: "2024", source: "PHB '24",
      desc: "Learn two Cleric cantrips and one 1st-level Cleric spell (always prepared; INT, WIS, or CHA spellcasting). Cast the 1st-level spell once per Long Rest without a slot, or using your spell slots; swap one spell on level-up (Repeatable for other lists)." },
    { name: "Magic Initiate (Druid) (2024)", category: "Origin", prereq: "None", ruleset: "2024", source: "PHB '24",
      desc: "Learn two Druid cantrips and one 1st-level Druid spell (always prepared; INT, WIS, or CHA spellcasting). Cast the 1st-level spell once per Long Rest without a slot, or using your spell slots; swap one spell on level-up." },
    { name: "Magic Initiate (Wizard) (2024)", category: "Origin", prereq: "None", ruleset: "2024", source: "PHB '24",
      desc: "Learn two Wizard cantrips and one 1st-level Wizard spell (always prepared; INT, WIS, or CHA spellcasting). Cast the 1st-level spell once per Long Rest without a slot, or using your spell slots; swap one spell on level-up." },
    { name: "Musician (2024)", category: "Origin", prereq: "None", ruleset: "2024", source: "PHB '24",
      desc: "Instrument Training: Gain proficiency with three Musical Instruments. Encouraging Song: After finishing a Short or Long Rest, play a song to grant Heroic Inspiration to a number of allies up to your Proficiency Bonus." },
    { name: "Savage Attacker (2024)", category: "Origin", prereq: "None", ruleset: "2024", source: "PHB '24",
      desc: "Once per turn when you hit a target with a weapon, roll the weapon's damage dice twice and use either roll against the target." },
    { name: "Skilled (2024)", category: "Origin", prereq: "None", ruleset: "2024", source: "PHB '24",
      desc: "Gain proficiency in any combination of three skills or tools of your choice (Repeatable)." },
    { name: "Tavern Brawler (2024)", category: "Origin", prereq: "None", ruleset: "2024", source: "PHB '24",
      desc: "Enhanced Unarmed Strike: Unarmed Strikes deal 1d4 + STR mod Bludgeoning damage. Damage Rerolls: Reroll 1s on Unarmed Strike damage dice. Improvised Weaponry: Proficiency with improvised weapons. Push: Once per turn on Unarmed hit, push target 5 ft away." },
    { name: "Tough (2024)", category: "Origin", prereq: "None", ruleset: "2024", source: "PHB '24",
      desc: "Hit Point maximum increases by an amount equal to twice your character level when you gain this feat, and increases by +2 every time you gain a level thereafter." },

    // Fighting Style Feats (Fighting Style Class Feature Prereq)
    { name: "Archery (2024)", category: "Fighting Style", prereq: "Fighting Style Feature", ruleset: "2024", source: "PHB '24",
      desc: "+2 bonus to attack rolls you make with Ranged weapons." },
    { name: "Blind Fighting (2024)", category: "Fighting Style", prereq: "Fighting Style Feature", ruleset: "2024", source: "PHB '24",
      desc: "Gain Blindsight with a range of 10 ft." },
    { name: "Defense (2024)", category: "Fighting Style", prereq: "Fighting Style Feature", ruleset: "2024", source: "PHB '24",
      desc: "While wearing Light, Medium, or Heavy armor, gain +1 bonus to Armor Class." },
    { name: "Dueling (2024)", category: "Fighting Style", prereq: "Fighting Style Feature", ruleset: "2024", source: "PHB '24",
      desc: "While holding a melee weapon in one hand and no other weapons, gain +2 bonus to damage rolls with that weapon." },
    { name: "Great Weapon Fighting (2024)", category: "Fighting Style", prereq: "Fighting Style Feature", ruleset: "2024", source: "PHB '24",
      desc: "When rolling damage for a Melee weapon held with two hands (Two-Handed or Versatile property), treat any roll of 1 or 2 on a damage die as a 3." },
    { name: "Interception (2024)", category: "Fighting Style", prereq: "Fighting Style Feature", ruleset: "2024", source: "PHB '24",
      desc: "Reaction (wielding Shield or Simple/Martial weapon): reduce damage dealt to a creature within 5 ft by 1d10 + Proficiency Bonus." },
    { name: "Protection (2024)", category: "Fighting Style", prereq: "Fighting Style Feature", ruleset: "2024", source: "PHB '24",
      desc: "Reaction (wielding Shield): impose Disadvantage on attack rolls against a target other than you within 5 ft until the start of the attacker's next turn (while within 5 ft)." },
    { name: "Thrown Weapon Fighting (2024)", category: "Fighting Style", prereq: "Fighting Style Feature", ruleset: "2024", source: "PHB '24",
      desc: "When hitting with a ranged attack roll using a weapon with the Thrown property, deal +2 bonus damage." },
    { name: "Two-Weapon Fighting (2024)", category: "Fighting Style", prereq: "Fighting Style Feature", ruleset: "2024", source: "PHB '24",
      desc: "When making the extra attack of the Light weapon property, add your ability modifier to the attack's damage roll." },
    { name: "Unarmed Fighting (2024)", category: "Fighting Style", prereq: "Fighting Style Feature", ruleset: "2024", source: "PHB '24",
      desc: "Unarmed Strikes deal 1d6 + STR mod Bludgeoning damage (1d8 if holding no weapons or shield). At start of each turn, deal 1d4 Bludgeoning damage to one creature you are grappling." },

    // General Feats (Lv 4+, grant +1 ASI)
    { name: "Ability Score Improvement (2024)", category: "General", prereq: "Level 4+", ruleset: "2024", source: "PHB '24",
      desc: "Increase one ability score by 2, or two ability scores by 1 (maximum 20)." },
    { name: "Crossbow Expert (2024)", category: "General", prereq: "Level 4+, DEX 13+", ruleset: "2024", source: "PHB '24",
      desc: "+1 DEX (max 20). Ignore Loading property of crossbows and fire even while holding something in your other hand. Being within 5 ft of an enemy doesn't impose Disadvantage on ranged attack rolls. Dual Wielding: add ability modifier to Light crossbow extra attack damage." },
    { name: "Dual Wielder (2024)", category: "General", prereq: "Level 4+, STR or DEX 13+", ruleset: "2024", source: "PHB '24",
      desc: "+1 STR or DEX (max 20). Enhanced Dual Wielding: attacking with a Light weapon allows one extra Bonus Action attack with a different non-Two-Handed Melee weapon. Quick Draw: draw/stow two non-Two-Handed weapons when you normally draw/stow one." },
    { name: "Fey Touched (2024)", category: "General", prereq: "Level 4+", ruleset: "2024", source: "PHB '24",
      desc: "+1 INT, WIS, or CHA (max 20). Always prepare Misty Step and one 1st-level Divination or Enchantment spell; cast each once/LR without a slot, or using spell slots." },
    { name: "Great Weapon Master (2024)", category: "General", prereq: "Level 4+, STR 13+", ruleset: "2024", source: "PHB '24",
      desc: "+1 STR (max 20). Heavy Weapon Mastery: Add your Proficiency Bonus to damage rolls when hitting with a Heavy weapon during the Attack action. Hew: On a Critical Hit or reducing a creature to 0 HP with a Melee weapon, make one Bonus Action Melee weapon attack." },
    { name: "Mage Slayer (2024)", category: "General", prereq: "Level 4+", maxUses: 1, restType: "short", ruleset: "2024", source: "PHB '24",
      desc: "+1 STR or DEX (max 20). Concentration Breaker: Creatures damaged by you have Disadvantage on Concentration saves. Guarded Mind (1/Short or Long Rest): Automatically succeed on a failed INT, WIS, or CHA saving throw." },
    { name: "Polearm Master (2024)", category: "General", prereq: "Level 4+, STR or DEX 13+", ruleset: "2024", source: "PHB '24",
      desc: "+1 STR or DEX (max 20). Pole Strike: Bonus Action 1d4 bludgeoning strike after attacking with Quarterstaff, Spear, or Heavy Reach polearm. Reactive Strike: Reaction attack when a creature enters the Reach of that weapon." },
    { name: "Resilient (2024)", category: "General", prereq: "Level 4+", ruleset: "2024", source: "PHB '24",
      desc: "+1 to one ability score in which you lack saving throw proficiency (max 20), and gain Proficiency in saving throws with that ability." },
    { name: "Sentinel (2024)", category: "General", prereq: "Level 4+, STR or DEX 13+", ruleset: "2024", source: "PHB '24",
      desc: "+1 STR or DEX (max 20). Guardian: Reaction Opportunity Attack when a creature within 5 ft takes Disengage or hits an ally. Halt: Opportunity Attacks reduce the target's Speed to 0 for the rest of the turn." },
    { name: "Shadow Touched (2024)", category: "General", prereq: "Level 4+", ruleset: "2024", source: "PHB '24",
      desc: "+1 INT, WIS, or CHA (max 20). Always prepare Invisibility and one 1st-level Illusion or Necromancy spell; cast each once/LR without a slot, or using spell slots." },
    { name: "Sharpshooter (2024)", category: "General", prereq: "Level 4+, DEX 13+", ruleset: "2024", source: "PHB '24",
      desc: "+1 DEX (max 20). Bypass Cover: Ranged weapon attacks ignore Half and Three-Quarters Cover. Firing in Melee: Being within 5 ft of an enemy doesn't impose Disadvantage on ranged weapon attacks. Long Shots: Attacking at long range doesn't impose Disadvantage." },
    { name: "Shield Master (2024)", category: "General", prereq: "Level 4+, Shield Training", ruleset: "2024", source: "PHB '24",
      desc: "+1 STR (max 20). Shield Bash: Once per turn when hitting with a melee weapon in the Attack action while wielding a Shield, force STR save (DC 8 + STR + PB) to Push 5 ft or knock Prone. Interpose Shield: Reaction when succeeding on a DEX save for half damage to take 0 damage." },
    { name: "Speedy (2024)", category: "General", prereq: "Level 4+, DEX or CON 13+", ruleset: "2024", source: "PHB '24",
      desc: "+1 DEX or CON (max 20). Speed increases by +10 ft. Dash ignores Difficult Terrain. Opportunity Attacks against you have Disadvantage." },
    { name: "Telekinetic (2024)", category: "General", prereq: "Level 4+", ruleset: "2024", source: "PHB '24",
      desc: "+1 INT, WIS, or CHA (max 20). Learn Mage Hand (invisible, 60-ft range, no V/S). Bonus Action: Shove one creature within 30 ft 5 ft toward or away (STR save DC 8 + chosen mod + PB)." },
    { name: "War Caster (2024)", category: "General", prereq: "Level 4+, Spellcasting or Pact Magic", ruleset: "2024", source: "PHB '24",
      desc: "+1 INT, WIS, or CHA (max 20). Concentration: Advantage on CON saves to maintain Concentration. Reactive Spell: Reaction when a creature provokes an Opportunity Attack to cast a 1-Action spell targeting only it (or a willing ally!). Somatic Components: Cast spells with S components while both hands hold weapons/shields." },

    // All 12 Epic Boons (Lv 19+, +1 ASI max 30)
    { name: "Boon of Combat Prowess", category: "Epic Boon", prereq: "Level 19+", ruleset: "2024", source: "PHB '24",
      desc: "+1 to any ability score (max 30). Peerless Aim: Once per turn when you miss with an attack roll, you can hit instead." },
    { name: "Boon of Dimensional Travel", category: "Epic Boon", prereq: "Level 19+", ruleset: "2024", source: "PHB '24",
      desc: "+1 to any ability score (max 30). Blink Steps: Immediately after taking the Attack or Magic action, teleport up to 30 ft to an unoccupied space you can see." },
    { name: "Boon of Energy Resistance", category: "Epic Boon", prereq: "Level 19+", ruleset: "2024", source: "PHB '24",
      desc: "+1 to any ability score (max 30). Energy Resistances: Choose two of Acid, Cold, Fire, Lightning, Necrotic, Poison, Psychic, Radiant, or Thunder to gain Resistance (swappable after Long Rest). Energy Redirection: Reaction when taking chosen damage to blast another creature within 60 ft (DEX save DC 8+CON+PB, 2d12 + CON mod)." },
    { name: "Boon of Fate", category: "Epic Boon", prereq: "Level 19+", maxUses: 1, restType: "short", ruleset: "2024", source: "PHB '24",
      desc: "+1 to any ability score (max 30). Improve Fate: When you or another creature within 60 ft fails/succeeds on a D20 Test, roll 2d4 and add or subtract from the total (1/Initiative roll or Short/Long Rest)." },
    { name: "Boon of Fortitude", category: "Epic Boon", prereq: "Level 19+", ruleset: "2024", source: "PHB '24",
      desc: "+1 to any ability score (max 30). Fortified Health: Hit Point maximum increases by +40, and once per turn when you regain HP, gain bonus HP equal to your CON modifier." },
    { name: "Boon of Irresistible Offense", category: "Epic Boon", prereq: "Level 19+", ruleset: "2024", source: "PHB '24",
      desc: "+1 STR or DEX (max 30). Overcome Defenses: Your Bludgeoning, Piercing, and Slashing damage ignores Resistance. Overwhelming Strike: Rolling a 20 on an attack roll deals extra damage equal to the chosen ability score." },
    { name: "Boon of Recovery", category: "Epic Boon", prereq: "Level 19+", maxUses: 1, restType: "long", ruleset: "2024", source: "PHB '24",
      desc: "+1 to any ability score (max 30). Last Stand (1/LR): Dropping to 0 HP instead restores half your Hit Point maximum. Recover Vitality (1/LR): Bonus Action to spend up to 10d10 recovery pool dice to heal." },
    { name: "Boon of Skill", category: "Epic Boon", prereq: "Level 19+", ruleset: "2024", source: "PHB '24",
      desc: "+1 to any ability score (max 30). All-Around Adept: Gain proficiency in ALL skills, and gain Expertise in one skill of your choice." },
    { name: "Boon of Speed", category: "Epic Boon", prereq: "Level 19+", ruleset: "2024", source: "PHB '24",
      desc: "+1 to any ability score (max 30). Escape Artist: Bonus Action to take Disengage and end the Grappled condition. Quickness: Speed increases by +30 ft." },
    { name: "Boon of Spell Recall", category: "Epic Boon", prereq: "Level 19+, Spellcasting Feature", ruleset: "2024", source: "PHB '24",
      desc: "+1 INT, WIS, or CHA (max 30). Free Casting: Whenever you cast a 1st–4th level spell using a spell slot, roll 1d4; if the number equals the slot level, the slot is not expended." },
    { name: "Boon of the Night Spirit", category: "Epic Boon", prereq: "Level 19+", ruleset: "2024", source: "PHB '24",
      desc: "+1 to any ability score (max 30). Merge with Shadows: Bonus Action while in Dim Light/Darkness to become Invisible until attacking, damaging, or casting. Shadowy Form: Resistance to all damage except Psychic and Radiant while in Dim Light/Darkness." },
    { name: "Boon of Truesight", category: "Epic Boon", prereq: "Level 19+", ruleset: "2024", source: "PHB '24",
      desc: "+1 to any ability score (max 30). Truesight out to 60 ft." }
  ];

  // =========================================================================
  // 2024 CLASS OPTIONS (Invocations, Metamagic, Fighting Styles, Mastery Summary)
  // =========================================================================
  const DND_CLASS_OPTIONS_2024 = {
    invocations: [
      { name: "Pact of the Blade (2024)", prereq: "Warlock Lv 1", desc: "Bonus Action: conjure a Pact weapon or bond a magic weapon; proficient with it, use Charisma for attacks/damage, and deal Necrotic, Psychic, or Radiant damage instead of normal type." },
      { name: "Pact of the Chain (2024)", prereq: "Warlock Lv 1", desc: "Learn Find Familiar (cast as Magic action without components; extra forms: Imp, Pseudodragon, Quasit, Skeleton, Slaad Tadpole, Sphinx of Wonder, Sprite, Venomous Snake); can forgo an attack so familiar attacks as a Reaction." },
      { name: "Pact of the Tome (2024)", prereq: "Warlock Lv 1", desc: "Conjure a Book of Shadows containing three cantrips from any class and two 1st-level Ritual spells from any class (you count as having them prepared while carrying the book) + acts as Arcane Focus." },
      { name: "Agonizing Blast (2024)", prereq: "Warlock Lv 2, Damage Cantrip", desc: "Choose one known Warlock damage cantrip (e.g., Eldritch Blast, True Strike): add your Charisma modifier to each damage roll (Repeatable for other cantrips)." },
      { name: "Lessons of the First Ones (2024)", prereq: "Warlock Lv 2", desc: "Gain an Origin Feat of your choice (Repeatable)." },
      { name: "Thirsting Blade (2024)", prereq: "Warlock Lv 5, Pact of the Blade", desc: "Attack twice instead of once whenever you take the Attack action with your Pact weapon (upgrades to 3 attacks with Devouring Blade at Lv 12)." },
      { name: "Devouring Blade (2024)", prereq: "Warlock Lv 12, Thirsting Blade", desc: "Your Extra Attack from Thirsting Blade grants two extra attacks (three total weapon attacks per Attack action) with your Pact weapon." }
    ],
    metamagic: [
      { name: "Careful Spell (2024)", cost: "1 SP", desc: "Protect up to CHA mod creatures from a save spell: they automatically succeed AND take 0 damage on half-damage saves." },
      { name: "Heightened Spell (2024)", cost: "2 SP", desc: "Impose Disadvantage on ALL saving throws one target makes against the spell (reduced from 3 SP to 2 SP!)." },
      { name: "Quickened Spell (2024)", cost: "2 SP", desc: "Change an Action spell to a Bonus Action (cannot cast another leveled slot spell on the same turn)." },
      { name: "Seeking Spell (2024)", cost: "1 SP", desc: "If a spell attack misses, spend 1 Sorcery Point to reroll the d20 (down from 2 SP!)." },
      { name: "Subtle Spell (2024)", cost: "1 SP", desc: "Cast a spell without Verbal, Somatic, or non-costly/non-consumed Material components." },
      { name: "Twinned Spell (2024)", cost: "1 SP", desc: "When casting a spell that can target an additional creature when upcast, spend 1 SP to increase the effective spell level by 1 for extra targets." }
    ]
  };

  globalScope.DND_CLASS_FEATURES_2024 = DND_CLASS_FEATURES_2024;
  globalScope.DND_SUBCLASS_CATALOG_2024 = DND_SUBCLASS_CATALOG_2024;
  globalScope.DND_WEAPON_MASTERIES_2024 = DND_WEAPON_MASTERIES_2024;
  globalScope.DND_WEAPON_MASTERY_MAP_2024 = DND_WEAPON_MASTERY_MAP_2024;
  globalScope.DND_SPECIES_2024 = DND_SPECIES_2024;
  globalScope.DND_BACKGROUNDS_2024 = DND_BACKGROUNDS_2024;
  globalScope.DND_FEATS_2024 = DND_FEATS_2024;
  globalScope.DND_CLASS_OPTIONS_2024 = DND_CLASS_OPTIONS_2024;
  globalScope.DND_SPELLS_2024 = DND_SPELLS_2024;
  globalScope.hydrate2024SpellsFromBase = hydrate2024SpellsFromBase;
})(typeof window !== "undefined" ? window : globalThis);
