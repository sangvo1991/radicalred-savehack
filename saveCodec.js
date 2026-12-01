import {
  buildEditableMovePool,
  buildPokemonBlueprint,
  estimateLevelFromExperience,
  getMaxMovePp,
  resolveEffectiveSpecies,
  resolveTrickRoomNature
} from './pokemonLogic.js';

const NAME_OFFSET = 0x000;
const TRAINED_ID_OFFSET = 0x00A;
const SAVE_SECTOR_COUNT = 14;
const SAVE_SLOT_COUNT = 2;
const SAVE_SECTOR_SIZE = 0x1000;
const SAVE_SECTOR_DATA_SIZE = 0x0FF4;
const TRAINER_INFO_LOGICAL_OFFSET = 0x0000;
const GAME_SPECIFIC_LOGICAL_OFFSET = SAVE_SECTOR_DATA_SIZE * 4;
const EXTRA_BOX_SECTOR_DATA_SIZE = 0x0FF0;
const SAVE_SECTOR_CHECKSUM_SIZES = [
  0x0F24,
  0x0FF0,
  0x0FF0,
  0x0FF0,
  0x0D98,
  0x0FF0,
  0x0FF0,
  0x0FF0,
  0x0FF0,
  0x0FF0,
  0x0FF0,
  0x0FF0,
  0x0FF0,
  0x0450
];
const SAVE_BLOCK2_SIZE = SAVE_SECTOR_CHECKSUM_SIZES[0];
const SAVE_BLOCK1_CHUNK_SIZES = SAVE_SECTOR_CHECKSUM_SIZES.slice(1, 5);
const POKEMON_STORAGE_CHUNK_SIZES = SAVE_SECTOR_CHECKSUM_SIZES.slice(5);
const SAVE_BLOCK1_SIZE = SAVE_BLOCK1_CHUNK_SIZES.reduce((sum, size) => sum + size, 0);
const POKEMON_STORAGE_SIZE = POKEMON_STORAGE_CHUNK_SIZES.reduce((sum, size) => sum + size, 0);
const EXTRA_BOX_STORAGE_SIZE = EXTRA_BOX_SECTOR_DATA_SIZE * 2;
const EXTRA_BOX_SECTOR_IDS = [30, 31];
const PARTY_COUNT_SAVE_BLOCK1_OFFSET = 0x0034;
const PARTY_POKEMON_SAVE_BLOCK1_OFFSET = 0x0038;
const PARTY_POKEMON_SIZE = 100;
const PARTY_POKEMON_CAPACITY = 6;
const PC_ITEM_STORAGE_OFFSET = 0x0298;
const PC_ITEM_COUNT = 30;
const PC_ITEM_SLOT_SIZE = 4;
const PARTY_POKEMON_SPECIES_OFFSET = 0x20;
const PARTY_POKEMON_HELD_ITEM_OFFSET = 0x22;
const PARTY_POKEMON_EXP_OFFSET = 0x24;
const PARTY_POKEMON_MOVES_OFFSET = 0x2C;
const PARTY_POKEMON_PP_OFFSET = 0x34;
const PARTY_POKEMON_EVS_OFFSET = 0x38;
const PARTY_POKEMON_IVS_OFFSET = 0x48;
const PARTY_POKEMON_LEVEL_OFFSET = 0x54;
const PARTY_POKEMON_CURRENT_HP_OFFSET = 0x56;
const PARTY_POKEMON_MAX_HP_OFFSET = 0x58;
const PARTY_POKEMON_ATTACK_OFFSET = 0x5A;
const PARTY_POKEMON_DEFENSE_OFFSET = 0x5C;
const PARTY_POKEMON_SPEED_OFFSET = 0x5E;
const PARTY_POKEMON_SP_ATTACK_OFFSET = 0x60;
const PARTY_POKEMON_SP_DEFENSE_OFFSET = 0x62;
const POKEMON_STORAGE_PRIMARY_BOX_OFFSET = 0x0004;
const BOX_POKEMON_SIZE = 58;
const BOX_CAPACITY = 30;
const BOX_COUNT = 25;
const PRIMARY_BOX_COUNT = 19;
const BOX_20_SAVE_OFFSET = 0x0B0C;
const BOX_23_SAVE_BLOCK1_OFFSET = 0x1F08;
const BOX_24_SAVE_BLOCK1_OFFSET = BOX_23_SAVE_BLOCK1_OFFSET + BOX_CAPACITY * BOX_POKEMON_SIZE;
const BOX_25_SAVE_BLOCK2_OFFSET = 0x00B0;
const POKEMON_NAME_OFFSET = 0x08;
const POKEMON_NAME_LENGTH = 10;
const POKEMON_LANGUAGE_OFFSET = 0x12;
const POKEMON_FLAGS_OFFSET = 0x13;
const POKEMON_OT_NAME_OFFSET = 0x14;
const POKEMON_OT_NAME_LENGTH = 7;
const POKEMON_MARKINGS_OFFSET = 0x1B;
const POKEMON_HAS_SPECIES_MASK = 0x02;
const POKEMON_LANGUAGE_MIN = 0x01;
const POKEMON_LANGUAGE_MAX = 0x07;
const BOX_POKEMON_SPECIES_OFFSET = 0x1C;
const BOX_POKEMON_HELD_ITEM_OFFSET = 0x1E;
const BOX_POKEMON_EXP_OFFSET = 0x20;
const BOX_POKEMON_PP_BONUSES_OFFSET = 0x24;
const BOX_POKEMON_FRIENDSHIP_OFFSET = 0x25;
const BOX_POKEMON_POKEBALL_OFFSET = 0x26;
const BOX_POKEMON_MOVES_OFFSET = 0x27;
const BOX_POKEMON_EVS_OFFSET = 0x2C;
const BOX_POKEMON_POKERUS_OFFSET = 0x32;
const BOX_POKEMON_MET_LOCATION_OFFSET = 0x33;
const BOX_POKEMON_MET_INFO_OFFSET = 0x34;
const BOX_POKEMON_IVS_OFFSET = 0x36;
const MAX_SPECIES_ID = 1375;
const HARDMODE_BITFLAG = 0x0DB2;
const RESTRICTED_BITFLAG = 0x0DC3;
const SCALED_SPECIES_BITFLAG = 0x0F2B;
const NORMAL_SPECIES_LEARNSET_ABILITY_BITFLAG = 0x0F2C;
const EVENT_FLAG_BASE = 0x0EE0;
const RANDOMIZER_SPECIES_EVENT_FLAGS = [
  0x53,
  0x821,
  0x823,
  0x825,
  0x827,
  0x930,
  0x93A,
  0x940,
  0x94F,
  0x103E,
  0x104A,
  0x104E
];
const DEFAULT_LANGUAGE = 0x02;
const DEFAULT_FRIENDSHIP = 70;
const DEFAULT_MET_GAME = 0x04;
const DEFAULT_POKEBALL_ID = 0x03;
const ALL_31_IVS_BITFIELD = 0x3FFFFFFF;
const HIDDEN_ABILITY_IV_MASK = 0x80000000;
const NON_HIDDEN_ABILITY_IV_MASK = 0x7FFFFFFF;
const SPEED_IV_SHIFT = 15;
const SPEED_IV_MASK = 0x1F << SPEED_IV_SHIFT;
const IMPORT_NATURE_IDS = {
  timid: 10,
  jolly: 13
};
const NATURE_NAMES = [
  'Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty',
  'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax',
  'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive',
  'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash',
  'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky'
];
const PARTY_TEMPLATE_HEX = 'f37706ef909346ffc4dde6d5d7dcddff2c220202c2ffffffffffff000000000099018b00dd0000000065030011015d009c0000000a190523000000000000000000000000009d0502ffffff3f000000000000000005ff19001a00100010000e0010001100';

// Converts a compact hex template into mutable bytes for fallback party entry creation.
function hexToBytes(hex) {
  const clean = hex.trim();
  const bytes = new Uint8Array(clean.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(clean.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

const PARTY_TEMPLATE_BYTES = hexToBytes(PARTY_TEMPLATE_HEX);

// Reads one little-endian 16-bit value from a Uint8Array.
function readUint16LE(bytes, offset) {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

// Reads one little-endian 32-bit value from a Uint8Array.
function readUint32LE(bytes, offset) {
  return (
    bytes[offset]
    | (bytes[offset + 1] << 8)
    | (bytes[offset + 2] << 16)
    | (bytes[offset + 3] << 24)
  ) >>> 0;
}

// Uses the Generation III shiny formula for one stored Pokemon personality value.
function isShinyPersonality(personality, trainerId) {
  const trainerXor = ((trainerId & 0xFFFF) ^ (trainerId >>> 16)) & 0xFFFF;
  const personalityXor = ((personality & 0xFFFF) ^ (personality >>> 16)) & 0xFFFF;
  return (trainerXor ^ personalityXor) < 8;
}

// Writes one little-endian 16-bit value into a Uint8Array.
function writeUint16LE(bytes, offset, value) {
  bytes[offset] = value & 0xFF;
  bytes[offset + 1] = (value >>> 8) & 0xFF;
}

// Writes one little-endian 32-bit value into a Uint8Array.
function writeUint32LE(bytes, offset, value) {
  bytes[offset] = value & 0xFF;
  bytes[offset + 1] = (value >>> 8) & 0xFF;
  bytes[offset + 2] = (value >>> 16) & 0xFF;
  bytes[offset + 3] = (value >>> 24) & 0xFF;
}

// Normalizes ability-slot labels so save edits can share one consistent code path.
function normalizeAbilitySlotKey(abilitySlotKey, fallback = 'primary') {
  return abilitySlotKey === 'secondary' || abilitySlotKey === 'hidden' || abilitySlotKey === 'primary'
    ? abilitySlotKey
    : fallback;
}

// Decodes the stored ability slot from the RR save's personality and hidden-ability flag bits.
function getStoredAbilitySlotKey(personality, ivsValue) {
  if ((ivsValue & HIDDEN_ABILITY_IV_MASK) !== 0) {
    return 'hidden';
  }

  return (personality & 0x01) === 1 ? 'secondary' : 'primary';
}

// Expands a move list into direct party PP bytes with every move fully PP-maxed.
function buildStoredMovePpValues(moveIds, coreData) {
  const ppValues = [0, 0, 0, 0];
  moveIds.slice(0, 4).forEach((moveId, moveIndex) => {
    ppValues[moveIndex] = getMaxMovePp(coreData.moves?.[moveId]?.pp || 0);
  });
  return ppValues;
}

// Encodes box PP bonuses so every stored move behaves as if all three PP Ups were used.
function buildMaxedBoxPpBonuses(moveIds) {
  let bonuses = 0;
  moveIds.slice(0, 4).forEach((moveId, moveIndex) => {
    if (Number(moveId) > 0) {
      bonuses |= 0x03 << (moveIndex * 2);
    }
  });
  return bonuses;
}

// Writes or clears the hidden-ability flag while leaving the rest of the IV payload untouched.
function applyHiddenAbilityFlag(ivsValue, abilitySlotKey) {
  const normalizedAbilitySlotKey = normalizeAbilitySlotKey(abilitySlotKey);
  return normalizedAbilitySlotKey === 'hidden'
    ? ((ivsValue | HIDDEN_ABILITY_IV_MASK) >>> 0)
    : ((ivsValue & NON_HIDDEN_ABILITY_IV_MASK) >>> 0);
}

// Reads or replaces the five-bit Speed IV while preserving every other IV and RR flag bit.
function getSpeedIv(ivsValue) {
  return ((ivsValue >>> SPEED_IV_SHIFT) & 0x1F) >>> 0;
}

function applySpeedIv(ivsValue, speedIv) {
  const normalizedSpeedIv = Math.min(31, Math.max(0, Number(speedIv) || 0));
  return (((ivsValue & ~SPEED_IV_MASK) | (normalizedSpeedIv << SPEED_IV_SHIFT)) >>> 0);
}

// Decodes one save-format string using the same terminators as the live parser.
function decodeSaveString(bytes, offset, maxLength, characterEncodings) {
  let value = '';
  for (let index = 0; index < maxLength; index += 1) {
    const charCode = bytes[offset + index];
    if (charCode === 0xFF || charCode === 0x00) {
      break;
    }
    value += characterEncodings[charCode] || '';
  }
  return value;
}

// Encodes nicknames and trainer names back into the save's text format.
function encodeSaveString(value, maxLength, encodingMap) {
  const bytes = new Uint8Array(maxLength);
  bytes.fill(0xFF);
  const characters = Array.from(String(value ?? ''));
  for (let index = 0; index < Math.min(characters.length, maxLength); index += 1) {
    const encoded = encodingMap.get(characters[index]);
    bytes[index] = encoded ?? encodingMap.get('?') ?? 0xAB;
  }
  return bytes;
}

// Copies one byte slice into a standalone buffer so callers can mutate safely.
function copyBufferBytes(bytes, offset, size) {
  return bytes.slice(offset, offset + size);
}

// Returns whether the lightweight Radical Red record contains a real stored Pokemon.
function hasValidStoredPokemonMetadata(entryBytes) {
  const language = entryBytes[POKEMON_LANGUAGE_OFFSET];
  const flags = entryBytes[POKEMON_FLAGS_OFFSET];
  return language >= POKEMON_LANGUAGE_MIN
    && language <= POKEMON_LANGUAGE_MAX
    && (flags & POKEMON_HAS_SPECIES_MASK) !== 0;
}

// Builds the folded checksum stored in each active sector footer.
function calculateSectorChecksum(sectorData, size) {
  let checksum = 0;
  const wordCount = Math.floor(size / 4);
  for (let index = 0; index < wordCount; index += 1) {
    checksum = (checksum + readUint32LE(sectorData, index * 4)) >>> 0;
  }
  return ((checksum & 0xFFFF) + (checksum >>> 16)) & 0xFFFF;
}

// Locates the newest valid physical sector for every logical RR save chunk.
function findActiveSectorOffsets(fileBytes) {
  const activeOffsets = Array(SAVE_SECTOR_COUNT).fill(-1);
  const latestCounters = Array(SAVE_SECTOR_COUNT).fill(-1);
  const saveSize = SAVE_SECTOR_COUNT * SAVE_SLOT_COUNT * SAVE_SECTOR_SIZE;

  for (let offset = 0; offset < saveSize; offset += SAVE_SECTOR_SIZE) {
    const sectorId = readUint16LE(fileBytes, offset + 0x0FF4);
    if (sectorId < 0 || sectorId >= SAVE_SECTOR_COUNT) {
      continue;
    }

    const expectedChecksum = calculateSectorChecksum(
      fileBytes.subarray(offset, offset + SAVE_SECTOR_CHECKSUM_SIZES[sectorId]),
      SAVE_SECTOR_CHECKSUM_SIZES[sectorId]
    );
    const storedChecksum = readUint16LE(fileBytes, offset + 0x0FF6);
    if (storedChecksum !== expectedChecksum) {
      continue;
    }

    const saveCounter = readUint32LE(fileBytes, offset + 0x0FFC);
    if (saveCounter > latestCounters[sectorId]) {
      latestCounters[sectorId] = saveCounter;
      activeOffsets[sectorId] = offset;
    }
  }

  if (activeOffsets.some(offset => offset < 0)) {
    throw new Error('Unable to locate all active save sectors.');
  }

  return activeOffsets;
}

// Reassembles the save chunks the game actually serializes instead of assuming vanilla layout.
function buildSaveBlocks(fileBytes, activeSectorOffsets) {
  const saveBlock2 = copyBufferBytes(fileBytes, activeSectorOffsets[0], SAVE_BLOCK2_SIZE);
  const saveBlock1 = new Uint8Array(SAVE_BLOCK1_SIZE);
  const pokemonStorage = new Uint8Array(POKEMON_STORAGE_SIZE);
  const extraBoxStorage = new Uint8Array(EXTRA_BOX_STORAGE_SIZE);

  let cursor = 0;
  for (let index = 0; index < SAVE_BLOCK1_CHUNK_SIZES.length; index += 1) {
    const size = SAVE_BLOCK1_CHUNK_SIZES[index];
    const sectorOffset = activeSectorOffsets[index + 1];
    saveBlock1.set(fileBytes.subarray(sectorOffset, sectorOffset + size), cursor);
    cursor += size;
  }

  cursor = 0;
  for (let index = 0; index < POKEMON_STORAGE_CHUNK_SIZES.length; index += 1) {
    const size = POKEMON_STORAGE_CHUNK_SIZES[index];
    const sectorOffset = activeSectorOffsets[index + 5];
    pokemonStorage.set(fileBytes.subarray(sectorOffset, sectorOffset + size), cursor);
    cursor += size;
  }

  EXTRA_BOX_SECTOR_IDS.forEach((sectorId, index) => {
    const fileOffset = sectorId * SAVE_SECTOR_SIZE;
    extraBoxStorage.set(
      fileBytes.subarray(fileOffset, fileOffset + EXTRA_BOX_SECTOR_DATA_SIZE),
      index * EXTRA_BOX_SECTOR_DATA_SIZE
    );
  });

  return { saveBlock1, saveBlock2, pokemonStorage, extraBoxStorage };
}

// Rebuilds the same 14-sector logical save view that the main site parser reads from.
function buildLogicalSaveData(fileBytes, activeSectorOffsets) {
  const logicalBytes = new Uint8Array(SAVE_SECTOR_COUNT * SAVE_SECTOR_DATA_SIZE);

  for (let sectorId = 0; sectorId < SAVE_SECTOR_COUNT; sectorId += 1) {
    const sectorOffset = activeSectorOffsets[sectorId];
    const logicalOffset = sectorId * SAVE_SECTOR_DATA_SIZE;
    logicalBytes.set(
      fileBytes.subarray(sectorOffset, sectorOffset + SAVE_SECTOR_DATA_SIZE),
      logicalOffset
    );
  }

  return {
    bytes: logicalBytes,
    view: new DataView(logicalBytes.buffer)
  };
}

// Writes the edited save chunks back into their physical sectors with RR's checksum sizes.
function scatterSaveBlocks(fileBytes, state) {
  const { activeSectorOffsets, saveBlock1, saveBlock2, pokemonStorage, extraBoxStorage } = state;

  fileBytes.set(saveBlock2, activeSectorOffsets[0]);
  writeUint16LE(
    fileBytes,
    activeSectorOffsets[0] + 0x0FF6,
    calculateSectorChecksum(saveBlock2, SAVE_BLOCK2_SIZE)
  );

  let cursor = 0;
  for (let index = 0; index < SAVE_BLOCK1_CHUNK_SIZES.length; index += 1) {
    const size = SAVE_BLOCK1_CHUNK_SIZES[index];
    const sectorOffset = activeSectorOffsets[index + 1];
    const chunk = saveBlock1.subarray(cursor, cursor + size);
    fileBytes.set(chunk, sectorOffset);
    writeUint16LE(fileBytes, sectorOffset + 0x0FF6, calculateSectorChecksum(chunk, size));
    cursor += size;
  }

  cursor = 0;
  for (let index = 0; index < POKEMON_STORAGE_CHUNK_SIZES.length; index += 1) {
    const size = POKEMON_STORAGE_CHUNK_SIZES[index];
    const sectorOffset = activeSectorOffsets[index + 5];
    const chunk = pokemonStorage.subarray(cursor, cursor + size);
    fileBytes.set(chunk, sectorOffset);
    writeUint16LE(fileBytes, sectorOffset + 0x0FF6, calculateSectorChecksum(chunk, size));
    cursor += size;
  }

  EXTRA_BOX_SECTOR_IDS.forEach((sectorId, index) => {
    const fileOffset = sectorId * SAVE_SECTOR_SIZE;
    const sourceOffset = index * EXTRA_BOX_SECTOR_DATA_SIZE;
    fileBytes.set(
      extraBoxStorage.subarray(sourceOffset, sourceOffset + EXTRA_BOX_SECTOR_DATA_SIZE),
      fileOffset
    );
  });
}

// Reads the event flags that reveal which deterministic species pool the save uses.
function readSpeciesRandomizerEventFlags(logicalSaveView) {
  return Object.fromEntries(
    RANDOMIZER_SPECIES_EVENT_FLAGS.map(flagId => {
      const byteIndex = TRAINER_INFO_LOGICAL_OFFSET + EVENT_FLAG_BASE + (flagId >> 3);
      const bitIndex = flagId & 7;
      return [
        `0x${flagId.toString(16).toLowerCase()}`,
        ((logicalSaveView.getUint8(byteIndex) >> bitIndex) & 1) === 1
      ];
    })
  );
}

// Mirrors the repo's branch inference so generated summaries match the main site.
function inferSpeciesRandomizerBranchFromFlags(eventFlags) {
  const hasFlag = flagId => Boolean(eventFlags[`0x${flagId.toString(16).toLowerCase()}`]);
  if (!hasFlag(0x930) && hasFlag(0x104E)) return 'direct_1032';
  if (!hasFlag(0x930) && hasFlag(0x827) && hasFlag(0x93A)) return 'direct_1032';
  if (!hasFlag(0x930) && hasFlag(0x825) && hasFlag(0x93A)) return 'direct_979';
  if (!hasFlag(0x930) && hasFlag(0x53) && hasFlag(0x93A)) return 'direct_927';
  if (!hasFlag(0x930) && hasFlag(0x823) && hasFlag(0x93A)) return 'direct_904';
  if (!hasFlag(0x930) && hasFlag(0x821) && hasFlag(0x93A)) return 'direct_569';
  if (!hasFlag(0x930) && hasFlag(0x93A)) return 'direct_330';
  if (!hasFlag(0x930) && hasFlag(0x940)) return 'direct_1032';
  if (!hasFlag(0x930) && hasFlag(0x94F)) return 'special_132_a';
  if (!hasFlag(0x930) && hasFlag(0x103E)) return 'special_132_b';
  if (hasFlag(0x104A)) return 'special_921';
  return null;
}

// Extracts trainer metadata and randomizer flags from the same logical layout as the main site.
function parseSaveMetadata(logicalSave, coreData) {
  const trainerName = decodeSaveString(
    logicalSave.bytes,
    TRAINER_INFO_LOGICAL_OFFSET + NAME_OFFSET,
    8,
    coreData.abilityRandomizer.CHARACTER_ENCODINGS
  );
  const trainedId = logicalSave.view.getUint32(TRAINER_INFO_LOGICAL_OFFSET + TRAINED_ID_OFFSET, true);
  const speciesEventFlags = readSpeciesRandomizerEventFlags(logicalSave.view);
  const progression = typeof globalThis.saveProgression?.readStoryFlagsFromLogicalSave === 'function'
    ? globalThis.saveProgression.readStoryFlagsFromLogicalSave(logicalSave.view)
    : { summary: 'Unknown' };
  const branchKey = inferSpeciesRandomizerBranchFromFlags(speciesEventFlags);
  const branches = coreData.randomizerMetadata.RANDOMIZER_SPECIES_BRANCHES || {};
  const pools = coreData.randomizerMetadata.RANDOMIZER_SPECIES_POOLS || {};
  let poolKey = null;

  if (branchKey && branches[branchKey]?.deterministic && typeof branches[branchKey].poolKey === 'string') {
    poolKey = pools[branches[branchKey].poolKey] ? branches[branchKey].poolKey : null;
  }
  if (!poolKey && typeof coreData.randomizerMetadata.DEFAULT_RANDOMIZER_SPECIES_POOL === 'string') {
    poolKey = coreData.randomizerMetadata.DEFAULT_RANDOMIZER_SPECIES_POOL;
  }

  return {
    name: trainerName,
    trainedId,
    playerGender: logicalSave.view.getUint8(TRAINER_INFO_LOGICAL_OFFSET + 0x08) || 0,
    hardmode: (logicalSave.view.getUint8(GAME_SPECIFIC_LOGICAL_OFFSET + HARDMODE_BITFLAG) & 0x10) !== 0,
    restricted: (logicalSave.view.getUint8(GAME_SPECIFIC_LOGICAL_OFFSET + RESTRICTED_BITFLAG) & 0x40) !== 0,
    progression,
    random: {
      scaledSpecies: (logicalSave.view.getUint8(TRAINER_INFO_LOGICAL_OFFSET + SCALED_SPECIES_BITFLAG) & 0x04) !== 0,
      normalSpecies: (logicalSave.view.getUint8(TRAINER_INFO_LOGICAL_OFFSET + NORMAL_SPECIES_LEARNSET_ABILITY_BITFLAG) & 0x01) !== 0,
      learnset: (logicalSave.view.getUint8(TRAINER_INFO_LOGICAL_OFFSET + NORMAL_SPECIES_LEARNSET_ABILITY_BITFLAG) & 0x02) !== 0,
      abilities: (logicalSave.view.getUint8(TRAINER_INFO_LOGICAL_OFFSET + NORMAL_SPECIES_LEARNSET_ABILITY_BITFLAG) & 0x04) !== 0,
      speciesBranchKey: branchKey,
      speciesPoolKey: poolKey,
      speciesEventFlags
    }
  };
}

// Unpacks the 4x10-bit boxed move encoding Radical Red uses for PC storage.
function unpackBoxMoveIds(entryBytes) {
  let packed = 0n;
  for (let index = 0; index < 5; index += 1) {
    packed |= BigInt(entryBytes[BOX_POKEMON_MOVES_OFFSET + index]) << BigInt(index * 8);
  }

  const moveIds = [];
  for (let moveIndex = 0; moveIndex < 4; moveIndex += 1) {
    const moveId = Number((packed >> BigInt(moveIndex * 10)) & 0x03FFn);
    if (moveId > 0) {
      moveIds.push(moveId);
    }
  }

  return moveIds;
}

// Packs up to four move ids into the 5-byte boxed move representation.
function packBoxMoveIds(moveIds) {
  let packed = 0n;
  for (let moveIndex = 0; moveIndex < 4; moveIndex += 1) {
    const moveId = BigInt(moveIds[moveIndex] || 0);
    packed |= (moveId & 0x03FFn) << BigInt(moveIndex * 10);
  }

  return new Uint8Array([
    Number(packed & 0xFFn),
    Number((packed >> 8n) & 0xFFn),
    Number((packed >> 16n) & 0xFFn),
    Number((packed >> 24n) & 0xFFn),
    Number((packed >> 32n) & 0xFFn)
  ]);
}

// Returns the underlying editable buffer for one storage region key.
function getStateBuffer(state, storageKey) {
  switch (storageKey) {
    case 'saveBlock1':
      return state.saveBlock1;
    case 'saveBlock2':
      return state.saveBlock2;
    case 'pokemonStorage':
      return state.pokemonStorage;
    case 'extraBoxStorage':
      return state.extraBoxStorage;
    default:
      throw new Error(`Unknown save buffer "${storageKey}".`);
  }
}

// Maps one visible box slot to the real RR save buffer and entry offset.
function getBoxSlotLocation(boxNumber, slotIndex) {
  if (boxNumber >= 1 && boxNumber <= PRIMARY_BOX_COUNT) {
    return {
      storageKey: 'pokemonStorage',
      entryOffset: POKEMON_STORAGE_PRIMARY_BOX_OFFSET
        + (((boxNumber - 1) * BOX_CAPACITY) + slotIndex) * BOX_POKEMON_SIZE
    };
  }

  if (boxNumber >= 20 && boxNumber <= 22) {
    return {
      storageKey: 'extraBoxStorage',
      entryOffset: BOX_20_SAVE_OFFSET
        + ((boxNumber - 20) * BOX_CAPACITY + slotIndex) * BOX_POKEMON_SIZE
    };
  }

  if (boxNumber === 23) {
    return {
      storageKey: 'saveBlock1',
      entryOffset: BOX_23_SAVE_BLOCK1_OFFSET + slotIndex * BOX_POKEMON_SIZE
    };
  }

  if (boxNumber === 24) {
    return {
      storageKey: 'saveBlock1',
      entryOffset: BOX_24_SAVE_BLOCK1_OFFSET + slotIndex * BOX_POKEMON_SIZE
    };
  }

  if (boxNumber === 25) {
    return {
      storageKey: 'saveBlock2',
      entryOffset: BOX_25_SAVE_BLOCK2_OFFSET + slotIndex * BOX_POKEMON_SIZE
    };
  }

  throw new Error(`Unsupported box number ${boxNumber}.`);
}

// Builds a placeholder empty boxed slot so the editor can still target sparse data safely.
function buildSyntheticEmptyBoxSlot(boxNumber, slotIndex) {
  const { storageKey, entryOffset } = getBoxSlotLocation(boxNumber, slotIndex);
  return {
    kind: 'box',
    boxNumber,
    slotIndex,
    slotNumber: slotIndex + 1,
    storageKey,
    entryOffset,
    rawBytes: new Uint8Array(BOX_POKEMON_SIZE),
    present: false,
    speciesId: 0,
    nickname: '',
    trainerName: '',
    trainerId: 0,
    level: 0,
    exp: 0,
    heldItemId: 0,
    shiny: false,
    personality: 0,
    ivsValue: 0,
    abilitySlotKey: 'primary',
    moveIds: []
  };
}

// Pads a box to the full 30 visible/editable positions when parsed data comes back sparse.
function ensureBoxHasAllSlots(box) {
  const slotsByIndex = new Map(box.slots.map(slot => [slot.slotIndex, slot]));
  box.slots = Array.from({ length: BOX_CAPACITY }, (_, slotIndex) =>
    slotsByIndex.get(slotIndex) || buildSyntheticEmptyBoxSlot(box.boxNumber, slotIndex)
  );
}

// Reads one party slot into a UI-friendly object without mutating the save image.
function parsePartySlot(saveBlock1, slotIndex, coreData) {
  const entryOffset = PARTY_POKEMON_SAVE_BLOCK1_OFFSET + slotIndex * PARTY_POKEMON_SIZE;
  const rawBytes = copyBufferBytes(saveBlock1, entryOffset, PARTY_POKEMON_SIZE);
  const personality = readUint32LE(rawBytes, 0x00);
  const speciesId = readUint16LE(rawBytes, PARTY_POKEMON_SPECIES_OFFSET);
  const ivsValue = readUint32LE(rawBytes, PARTY_POKEMON_IVS_OFFSET);
  const nickname = decodeSaveString(
    rawBytes,
    POKEMON_NAME_OFFSET,
    POKEMON_NAME_LENGTH,
    coreData.abilityRandomizer.CHARACTER_ENCODINGS
  );
  const present = hasValidStoredPokemonMetadata(rawBytes)
    && speciesId > 0
    && speciesId <= MAX_SPECIES_ID
    && nickname.length > 0;

  const moveIds = [];
  for (let moveIndex = 0; moveIndex < 4; moveIndex += 1) {
    const moveId = readUint16LE(rawBytes, PARTY_POKEMON_MOVES_OFFSET + moveIndex * 2);
    if (moveId > 0) {
      moveIds.push(moveId);
    }
  }

  const trainerId = readUint32LE(rawBytes, 0x04);

  return {
    kind: 'party',
    slotIndex,
    slotNumber: slotIndex + 1,
    storageKey: 'saveBlock1',
    entryOffset,
    rawBytes,
    present,
    speciesId: present ? speciesId : 0,
    nickname: present ? nickname : '',
    trainerName: decodeSaveString(
      rawBytes,
      POKEMON_OT_NAME_OFFSET,
      POKEMON_OT_NAME_LENGTH,
      coreData.abilityRandomizer.CHARACTER_ENCODINGS
    ),
    trainerId,
    shiny: present && isShinyPersonality(personality, trainerId),
    personality,
    ivsValue,
    natureId: personality % 25,
    natureName: NATURE_NAMES[personality % 25],
    speedIv: getSpeedIv(ivsValue),
    abilitySlotKey: present ? getStoredAbilitySlotKey(personality, ivsValue) : 'primary',
    level: present ? rawBytes[PARTY_POKEMON_LEVEL_OFFSET] : 0,
    exp: present ? readUint32LE(rawBytes, PARTY_POKEMON_EXP_OFFSET) : 0,
    heldItemId: present ? readUint16LE(rawBytes, PARTY_POKEMON_HELD_ITEM_OFFSET) : 0,
    moveIds,
    currentHp: present ? readUint16LE(rawBytes, PARTY_POKEMON_CURRENT_HP_OFFSET) : 0,
    maxHp: present ? readUint16LE(rawBytes, PARTY_POKEMON_MAX_HP_OFFSET) : 0,
    attack: present ? readUint16LE(rawBytes, PARTY_POKEMON_ATTACK_OFFSET) : 0,
    defense: present ? readUint16LE(rawBytes, PARTY_POKEMON_DEFENSE_OFFSET) : 0,
    speed: present ? readUint16LE(rawBytes, PARTY_POKEMON_SPEED_OFFSET) : 0,
    specialAttack: present ? readUint16LE(rawBytes, PARTY_POKEMON_SP_ATTACK_OFFSET) : 0,
    specialDefense: present ? readUint16LE(rawBytes, PARTY_POKEMON_SP_DEFENSE_OFFSET) : 0
  };
}

// Reads one boxed slot into a UI-friendly object and estimates its level from stored exp.
function parseBoxSlot(state, boxNumber, slotIndex, coreData) {
  const { storageKey, entryOffset } = getBoxSlotLocation(boxNumber, slotIndex);
  const buffer = getStateBuffer(state, storageKey);
  const rawBytes = copyBufferBytes(buffer, entryOffset, BOX_POKEMON_SIZE);
  const personality = readUint32LE(rawBytes, 0x00);
  const speciesId = readUint16LE(rawBytes, BOX_POKEMON_SPECIES_OFFSET);
  const ivsValue = readUint32LE(rawBytes, BOX_POKEMON_IVS_OFFSET);
  const nickname = decodeSaveString(
    rawBytes,
    POKEMON_NAME_OFFSET,
    POKEMON_NAME_LENGTH,
    coreData.abilityRandomizer.CHARACTER_ENCODINGS
  );
  const present = hasValidStoredPokemonMetadata(rawBytes)
    && speciesId > 0
    && speciesId <= MAX_SPECIES_ID
    && nickname.length > 0;
  const mon = present ? coreData.species[speciesId] : null;
  const exp = present ? readUint32LE(rawBytes, BOX_POKEMON_EXP_OFFSET) : 0;

  const trainerId = readUint32LE(rawBytes, 0x04);

  return {
    kind: 'box',
    boxNumber,
    slotIndex,
    slotNumber: slotIndex + 1,
    storageKey,
    entryOffset,
    rawBytes,
    present,
    speciesId: present ? speciesId : 0,
    nickname: present ? nickname : '',
    trainerName: decodeSaveString(
      rawBytes,
      POKEMON_OT_NAME_OFFSET,
      POKEMON_OT_NAME_LENGTH,
      coreData.abilityRandomizer.CHARACTER_ENCODINGS
    ),
    trainerId,
    shiny: present && isShinyPersonality(personality, trainerId),
    personality,
    ivsValue,
    natureId: personality % 25,
    natureName: NATURE_NAMES[personality % 25],
    speedIv: getSpeedIv(ivsValue),
    abilitySlotKey: present ? getStoredAbilitySlotKey(personality, ivsValue) : 'primary',
    level: present && mon ? estimateLevelFromExperience(mon, exp, coreData) : 0,
    exp,
    heldItemId: present ? readUint16LE(rawBytes, BOX_POKEMON_HELD_ITEM_OFFSET) : 0,
    moveIds: present ? unpackBoxMoveIds(rawBytes) : []
  };
}

// Reads one PC item storage slot into a UI-friendly object.
function parsePcItemSlot(saveBlock1, slotIndex) {
  const entryOffset = PC_ITEM_STORAGE_OFFSET + slotIndex * PC_ITEM_SLOT_SIZE;
  const itemId = readUint16LE(saveBlock1, entryOffset);
  const quantity = readUint16LE(saveBlock1, entryOffset + 2);

  return {
    slotIndex,
    slotNumber: slotIndex + 1,
    entryOffset,
    itemId,
    quantity,
    present: itemId > 0 && quantity > 0
  };
}

// Rebuilds every team slot and PC box slot from the current working save buffers.
function hydrateSaveState(state, coreData) {
  const rawPartyCount = state.saveBlock1[PARTY_COUNT_SAVE_BLOCK1_OFFSET] || 0;
  state.partyCount = Math.min(PARTY_POKEMON_CAPACITY, Math.max(0, rawPartyCount));
  state.partySlots = Array.from(
    { length: PARTY_POKEMON_CAPACITY },
    (_, slotIndex) => parsePartySlot(state.saveBlock1, slotIndex, coreData)
  );
  state.boxes = Array.from({ length: BOX_COUNT }, (_, boxIndex) => ({
    boxNumber: boxIndex + 1,
    slots: []
  }));
  state.pcItems = Array.from(
    { length: PC_ITEM_COUNT },
    (_, slotIndex) => parsePcItemSlot(state.saveBlock1, slotIndex)
  );

  for (let boxNumber = 1; boxNumber <= BOX_COUNT; boxNumber += 1) {
    const box = state.boxes[boxNumber - 1];
    for (let slotIndex = 0; slotIndex < BOX_CAPACITY; slotIndex += 1) {
      box.slots.push(parseBoxSlot(state, boxNumber, slotIndex, coreData));
    }
    ensureBoxHasAllSlots(box);
  }

  return state;
}

// Loads one save file into editable working state.
export async function loadSaveFile(file, coreData) {
  const fileBytes = new Uint8Array(await file.arrayBuffer());
  const activeSectorOffsets = findActiveSectorOffsets(fileBytes);
  const saveBlocks = buildSaveBlocks(fileBytes, activeSectorOffsets);
  const logicalSave = buildLogicalSaveData(fileBytes, activeSectorOffsets);
  const state = {
    fileName: file.name,
    fileBytes,
    activeSectorOffsets,
    ...saveBlocks,
    metadata: parseSaveMetadata(logicalSave, coreData)
  };
  return hydrateSaveState(state, coreData);
}

// Returns a compact flag summary for the loaded save.
export function formatSaveFlags(metadata) {
  const flags = [];
  if (metadata.hardmode) {
    flags.push('Hardcore');
  } else if (metadata.restricted) {
    flags.push('Restricted');
  }
  if (metadata.random.normalSpecies) {
    flags.push('Random Species');
  }
  if (metadata.random.abilities) {
    flags.push('Random Abilities');
  }
  if (metadata.random.learnset) {
    flags.push('Random Learnset');
  }
  return flags.length ? flags.join(' / ') : 'No changes';
}

// Chooses a stable personality value while forcing neutral nature and a requested normal-ability slot.
// Hidden abilities are stored in the IV flag instead, so they reuse the primary personality parity.
function buildPersonalityValue(trainedId, speciesId, positionSeed, shiny = false, abilitySlotKey = 'primary') {
  const normalizedAbilitySlotKey = normalizeAbilitySlotKey(abilitySlotKey);
  const targetAbilityBit = normalizedAbilitySlotKey === 'secondary' ? 1 : 0;
  let value = (
    Math.imul((trainedId >>> 0) || 1, 1664525)
    + Math.imul((speciesId >>> 0) || 1, 1013904223)
    + positionSeed * 97
  ) >>> 0;
  value = (value - (value % 50) + (targetAbilityBit === 1 ? 25 : 0)) >>> 0;

  if (!shiny) {
    if (value !== 0) {
      return value;
    }

    return targetAbilityBit === 1 ? 25 : 50;
  }

  const trainerXor = ((trainedId & 0xFFFF) ^ (trainedId >>> 16)) & 0xFFFF;
  let startLow = (speciesId * 977 + positionSeed * 131) & 0xFFFF;
  if ((startLow & 0x01) !== targetAbilityBit) {
    startLow = (startLow + 1) & 0xFFFF;
  }

  for (let offset = 0; offset <= 0xFFFF; offset += 2) {
    const low = (startLow + offset) & 0xFFFF;
    for (let shinyValue = 0; shinyValue < 8; shinyValue += 1) {
      const high = (trainerXor ^ low ^ shinyValue) & 0xFFFF;
      const personality = ((((high << 16) >>> 0) | low) >>> 0);
      if (personality % 25 === 0 && (personality & 0x01) === targetAbilityBit && personality !== 0) {
        return personality;
      }
    }
  }

  throw new Error('Unable to construct a shiny personality value.');
}

// Retargets an existing Pokemon to primary or secondary ability while preserving nature and shiny state.
function buildRetargetedAbilityPersonality(currentPersonality, trainerId, abilitySlotKey) {
  const normalizedAbilitySlotKey = normalizeAbilitySlotKey(abilitySlotKey);
  const currentValue = currentPersonality >>> 0;
  if (normalizedAbilitySlotKey === 'hidden') {
    return currentValue;
  }

  const targetAbilityBit = normalizedAbilitySlotKey === 'secondary' ? 1 : 0;
  if ((currentValue & 0x01) === targetAbilityBit) {
    return currentValue;
  }

  const targetNature = currentValue % 25;
  const trainerXor = ((trainerId & 0xFFFF) ^ (trainerId >>> 16)) & 0xFFFF;
  const shouldBeShiny = isShinyPersonality(currentValue, trainerId);

  for (let low = targetAbilityBit; low <= 0xFFFF; low += 2) {
    if (shouldBeShiny) {
      for (let personalityXor = 0; personalityXor < 8; personalityXor += 1) {
        const high = (trainerXor ^ low ^ personalityXor) & 0xFFFF;
        const personality = ((((high << 16) >>> 0) | low) >>> 0);
        if (personality % 25 === targetNature) {
          return personality;
        }
      }
      continue;
    }

    const high = (trainerXor ^ low ^ 8) & 0xFFFF;
    const personality = ((((high << 16) >>> 0) | low) >>> 0);
    if (personality % 25 === targetNature) {
      return personality;
    }
  }

  throw new Error('Unable to update this Pokemon\'s ability slot.');
}

// Retargets nature while preserving the stored normal-ability parity and shiny status.
function buildRetargetedNaturePersonality(currentPersonality, trainerId, targetNature) {
  const currentValue = currentPersonality >>> 0;
  const normalizedNature = Math.min(24, Math.max(0, Number(targetNature) || 0));
  if (currentValue % 25 === normalizedNature) {
    return currentValue;
  }

  const targetAbilityBit = currentValue & 0x01;
  const trainerXor = ((trainerId & 0xFFFF) ^ (trainerId >>> 16)) & 0xFFFF;
  const shouldBeShiny = isShinyPersonality(currentValue, trainerId);
  const personalityXorValues = shouldBeShiny ? [0, 1, 2, 3, 4, 5, 6, 7] : [8];

  for (let low = targetAbilityBit; low <= 0xFFFF; low += 2) {
    for (const personalityXor of personalityXorValues) {
      const high = (trainerXor ^ low ^ personalityXor) & 0xFFFF;
      const personality = ((((high << 16) >>> 0) | low) >>> 0);
      if (personality !== 0 && personality % 25 === normalizedNature) {
        return personality;
      }
    }
  }

  throw new Error('Unable to update this Pokemon\'s nature.');
}

// Selects Timid for special attackers and Jolly for physical attackers or ties.
function getImportedPokemonNatureId(mon) {
  const attack = Number(mon?.stats?.[1]) || 0;
  const specialAttack = Number(mon?.stats?.[4]) || 0;
  return specialAttack > attack ? IMPORT_NATURE_IDS.timid : IMPORT_NATURE_IDS.jolly;
}

// Returns the Generation III nature multiplier for one non-HP stat index.
function getNatureMultiplier(natureId, statIndex) {
  const increasedStat = Math.floor(natureId / 5);
  const decreasedStat = natureId % 5;
  if (increasedStat === decreasedStat) {
    return 1;
  }
  if (statIndex === increasedStat) {
    return 1.1;
  }
  if (statIndex === decreasedStat) {
    return 0.9;
  }
  return 1;
}

// Recalculates party battle stats after nature or Speed IV changes.
function refreshPartyBattleStats(entryBytes, mon, level) {
  if (!mon?.stats || !level) {
    return;
  }

  const ivsValue = readUint32LE(entryBytes, PARTY_POKEMON_IVS_OFFSET);
  const natureId = readUint32LE(entryBytes, 0x00) % 25;
  const baseStats = [mon.stats[1], mon.stats[2], mon.stats[3], mon.stats[4], mon.stats[5]];
  const statOffsets = [
    PARTY_POKEMON_ATTACK_OFFSET,
    PARTY_POKEMON_DEFENSE_OFFSET,
    PARTY_POKEMON_SPEED_OFFSET,
    PARTY_POKEMON_SP_ATTACK_OFFSET,
    PARTY_POKEMON_SP_DEFENSE_OFFSET
  ];
  const ivShifts = [5, 10, 15, 20, 25];
  const evOffsets = [1, 2, 3, 4, 5];

  baseStats.forEach((baseStat, statIndex) => {
    const iv = (ivsValue >>> ivShifts[statIndex]) & 0x1F;
    const ev = entryBytes[PARTY_POKEMON_EVS_OFFSET + evOffsets[statIndex]] || 0;
    const neutralStat = Math.floor(((2 * baseStat + iv + Math.floor(ev / 4)) * level) / 100) + 5;
    const stat = Math.floor(neutralStat * getNatureMultiplier(natureId, statIndex));
    writeUint16LE(entryBytes, statOffsets[statIndex], stat);
  });
}

// Applies the Hardcore-only Trick Room preset or restores the normal 31 Speed IV.
function applyStoredTrickRoomSelection(entryBytes, ivsOffset, trainerId, enabled, mon = null, level = 0) {
  const currentIvsValue = readUint32LE(entryBytes, ivsOffset);
  writeUint32LE(entryBytes, ivsOffset, applySpeedIv(currentIvsValue, enabled ? 0 : 31));

  if (enabled) {
    const nature = resolveTrickRoomNature(mon);
    const personality = buildRetargetedNaturePersonality(
      readUint32LE(entryBytes, 0x00),
      trainerId,
      nature.id
    );
    writeUint32LE(entryBytes, 0x00, personality);
  }

  if (ivsOffset === PARTY_POKEMON_IVS_OFFSET) {
    refreshPartyBattleStats(entryBytes, mon, level);
  }
}

// Applies one requested ability slot to a stored entry without disturbing unrelated save fields.
function applyStoredAbilitySelection(entryBytes, ivsOffset, trainerId, abilitySlotKey) {
  const normalizedAbilitySlotKey = normalizeAbilitySlotKey(abilitySlotKey);
  const currentIvsValue = readUint32LE(entryBytes, ivsOffset);
  const updatedIvsValue = applyHiddenAbilityFlag(currentIvsValue, normalizedAbilitySlotKey);
  writeUint32LE(entryBytes, ivsOffset, updatedIvsValue);

  if (normalizedAbilitySlotKey === 'hidden') {
    return;
  }

  const currentPersonality = readUint32LE(entryBytes, 0x00);
  const updatedPersonality = buildRetargetedAbilityPersonality(
    currentPersonality,
    trainerId,
    normalizedAbilitySlotKey
  );
  writeUint32LE(entryBytes, 0x00, updatedPersonality);
}

// Rebuilds personality only when a stored Pokemon's shiny status changes.
// Keep its nature and ability slot stable so the edit does not otherwise alter the Pokemon.
function buildToggledShinyPersonality(currentPersonality, trainerId, shiny) {
  const currentValue = currentPersonality >>> 0;
  if (isShinyPersonality(currentValue, trainerId) === shiny) {
    return currentValue;
  }

  const targetNature = currentValue % 25;
  const targetAbilityBit = currentValue & 0x01;
  const trainerXor = ((trainerId & 0xFFFF) ^ (trainerId >>> 16)) & 0xFFFF;
  const shinyXorValues = shiny ? [0, 1, 2, 3, 4, 5, 6, 7] : [8];

  for (let low = targetAbilityBit; low <= 0xFFFF; low += 2) {
    for (const personalityXor of shinyXorValues) {
      const high = (trainerXor ^ low ^ personalityXor) & 0xFFFF;
      const personality = ((((high << 16) >>> 0) | low) >>> 0);
      if (personality % 25 === targetNature) {
        return personality;
      }
    }
  }

  throw new Error('Unable to update this Pokemon\'s shiny status.');
}

// Selects an occupied party slot as a donor so unknown bytes stay close to a real save entry.
function findPartyDonorBytes(state) {
  return state.partySlots.find(slot => slot.present)?.rawBytes || PARTY_TEMPLATE_BYTES;
}

// Selects an occupied box slot as a donor so met-location defaults stay close to the real save.
function findBoxDonorBytes(state, preferredSlotIndex = null) {
  if (Number.isInteger(preferredSlotIndex)) {
    for (const box of state.boxes) {
      const donor = box.slots.find(slot => slot.present && slot.slotIndex === preferredSlotIndex);
      if (donor) {
        return donor.rawBytes;
      }
    }
  }

  for (const box of state.boxes) {
    const donor = box.slots.find(slot => slot.present);
    if (donor) {
      return donor.rawBytes;
    }
  }

  return new Uint8Array(BOX_POKEMON_SIZE);
}

// Packs the level, game id, and OT gender bits into RR's compressed met-info field.
function buildMetInfo(level, playerGender) {
  return ((level & 0x7F) | (DEFAULT_MET_GAME << 7) | ((playerGender & 0x01) << 15)) & 0xFFFF;
}

// Creates one fully populated party record from a target species and the save's trainer metadata.
function buildPartyEntry(speciesId, slotIndex, state, coreData, heldItemId = 0, shiny = false, abilitySlotKey = 'primary', trickRoom = false) {
  const mon = coreData.species[speciesId];
  if (!mon) {
    throw new Error(`Unknown species id ${speciesId}.`);
  }

  const blueprint = buildPokemonBlueprint(mon, state.metadata, coreData, 5, heldItemId, trickRoom);
  const donorBytes = state.partySlots[slotIndex]?.present
    ? state.partySlots[slotIndex].rawBytes
    : findPartyDonorBytes(state);
  const entryBytes = new Uint8Array(donorBytes);
  let personality = buildPersonalityValue(
    state.metadata.trainedId,
    speciesId,
    slotIndex + 1,
    shiny,
    abilitySlotKey
  );
  if (trickRoom) {
    personality = buildRetargetedNaturePersonality(
      personality,
      state.metadata.trainedId,
      resolveTrickRoomNature(blueprint.mon).id
    );
  }

  writeUint32LE(entryBytes, 0x00, personality);
  writeUint32LE(entryBytes, 0x04, state.metadata.trainedId);
  entryBytes.set(
    encodeSaveString(mon.name, POKEMON_NAME_LENGTH, coreData.characterEncodingMap),
    POKEMON_NAME_OFFSET
  );
  entryBytes[POKEMON_LANGUAGE_OFFSET] = entryBytes[POKEMON_LANGUAGE_OFFSET] || DEFAULT_LANGUAGE;
  entryBytes[POKEMON_FLAGS_OFFSET] = POKEMON_HAS_SPECIES_MASK;
  entryBytes.set(
    encodeSaveString(state.metadata.name, POKEMON_OT_NAME_LENGTH, coreData.characterEncodingMap),
    POKEMON_OT_NAME_OFFSET
  );
  entryBytes[POKEMON_MARKINGS_OFFSET] = 0;
  writeUint16LE(entryBytes, PARTY_POKEMON_SPECIES_OFFSET, speciesId);
  writeUint16LE(entryBytes, PARTY_POKEMON_HELD_ITEM_OFFSET, heldItemId > 0 ? heldItemId : 0);
  writeUint32LE(entryBytes, PARTY_POKEMON_EXP_OFFSET, blueprint.exp);
  entryBytes.subarray(PARTY_POKEMON_MOVES_OFFSET, PARTY_POKEMON_MOVES_OFFSET + 8).fill(0);
  entryBytes.subarray(PARTY_POKEMON_PP_OFFSET, PARTY_POKEMON_PP_OFFSET + 4).fill(0);

  blueprint.moveIds.forEach((moveId, moveIndex) => {
    writeUint16LE(entryBytes, PARTY_POKEMON_MOVES_OFFSET + moveIndex * 2, moveId);
    entryBytes[PARTY_POKEMON_PP_OFFSET + moveIndex] = blueprint.pp[moveIndex];
  });

  entryBytes.subarray(PARTY_POKEMON_EVS_OFFSET, PARTY_POKEMON_EVS_OFFSET + 6).fill(0);
  writeUint32LE(
    entryBytes,
    PARTY_POKEMON_IVS_OFFSET,
    applySpeedIv(applyHiddenAbilityFlag(ALL_31_IVS_BITFIELD, abilitySlotKey), trickRoom ? 0 : 31)
  );
  entryBytes.subarray(0x4C, 0x54).fill(0);
  entryBytes[PARTY_POKEMON_LEVEL_OFFSET] = blueprint.level;
  entryBytes[PARTY_POKEMON_LEVEL_OFFSET + 1] = 0xFF;
  writeUint16LE(entryBytes, PARTY_POKEMON_CURRENT_HP_OFFSET, blueprint.stats.maxHp);
  writeUint16LE(entryBytes, PARTY_POKEMON_MAX_HP_OFFSET, blueprint.stats.maxHp);
  writeUint16LE(entryBytes, PARTY_POKEMON_ATTACK_OFFSET, blueprint.stats.attack);
  writeUint16LE(entryBytes, PARTY_POKEMON_DEFENSE_OFFSET, blueprint.stats.defense);
  writeUint16LE(entryBytes, PARTY_POKEMON_SPEED_OFFSET, blueprint.stats.speed);
  writeUint16LE(entryBytes, PARTY_POKEMON_SP_ATTACK_OFFSET, blueprint.stats.specialAttack);
  writeUint16LE(entryBytes, PARTY_POKEMON_SP_DEFENSE_OFFSET, blueprint.stats.specialDefense);
  refreshPartyBattleStats(entryBytes, blueprint.mon, blueprint.level);

  return entryBytes;
}

// Creates one fully populated boxed entry using RR's 58-byte compressed box format.
function buildBoxEntry(speciesId, boxNumber, slotIndex, state, coreData, heldItemId = 0, shiny = false, abilitySlotKey = 'primary', trickRoom = false) {
  const mon = coreData.species[speciesId];
  if (!mon) {
    throw new Error(`Unknown species id ${speciesId}.`);
  }

  const blueprint = buildPokemonBlueprint(mon, state.metadata, coreData, 5, heldItemId, trickRoom);
  const existingSlot = state.boxes[boxNumber - 1]?.slots?.[slotIndex];
  const donorBytes = existingSlot?.present ? existingSlot.rawBytes : findBoxDonorBytes(state, slotIndex);
  const donorLanguage = donorBytes[POKEMON_LANGUAGE_OFFSET];
  const donorMetLocation = donorBytes[BOX_POKEMON_MET_LOCATION_OFFSET];
  let personality = buildPersonalityValue(
    state.metadata.trainedId,
    speciesId,
    ((boxNumber - 1) * BOX_CAPACITY) + slotIndex + 1,
    shiny,
    abilitySlotKey
  );
  if (trickRoom) {
    personality = buildRetargetedNaturePersonality(
      personality,
      state.metadata.trainedId,
      resolveTrickRoomNature(blueprint.mon).id
    );
  }
  const entryBytes = new Uint8Array(BOX_POKEMON_SIZE);

  writeUint32LE(entryBytes, 0x00, personality);
  writeUint32LE(entryBytes, 0x04, state.metadata.trainedId);
  entryBytes.set(
    encodeSaveString(mon.name, POKEMON_NAME_LENGTH, coreData.characterEncodingMap),
    POKEMON_NAME_OFFSET
  );
  entryBytes[POKEMON_LANGUAGE_OFFSET] = donorLanguage >= POKEMON_LANGUAGE_MIN && donorLanguage <= POKEMON_LANGUAGE_MAX
    ? donorLanguage
    : DEFAULT_LANGUAGE;
  entryBytes[POKEMON_FLAGS_OFFSET] = POKEMON_HAS_SPECIES_MASK;
  entryBytes.set(
    encodeSaveString(state.metadata.name, POKEMON_OT_NAME_LENGTH, coreData.characterEncodingMap),
    POKEMON_OT_NAME_OFFSET
  );
  entryBytes[POKEMON_MARKINGS_OFFSET] = existingSlot?.present ? existingSlot.rawBytes[POKEMON_MARKINGS_OFFSET] : 0;

  writeUint16LE(entryBytes, BOX_POKEMON_SPECIES_OFFSET, speciesId);
  writeUint16LE(entryBytes, BOX_POKEMON_HELD_ITEM_OFFSET, heldItemId > 0 ? heldItemId : 0);
  writeUint32LE(entryBytes, BOX_POKEMON_EXP_OFFSET, blueprint.exp);
  entryBytes[BOX_POKEMON_PP_BONUSES_OFFSET] = buildMaxedBoxPpBonuses(blueprint.moveIds);
  entryBytes[BOX_POKEMON_FRIENDSHIP_OFFSET] = DEFAULT_FRIENDSHIP;
  entryBytes[BOX_POKEMON_POKEBALL_OFFSET] = DEFAULT_POKEBALL_ID;
  entryBytes.set(packBoxMoveIds(blueprint.moveIds), BOX_POKEMON_MOVES_OFFSET);
  entryBytes.subarray(BOX_POKEMON_EVS_OFFSET, BOX_POKEMON_EVS_OFFSET + 6).fill(0);
  entryBytes[BOX_POKEMON_POKERUS_OFFSET] = 0;
  entryBytes[BOX_POKEMON_MET_LOCATION_OFFSET] = donorMetLocation || 0;
  writeUint16LE(
    entryBytes,
    BOX_POKEMON_MET_INFO_OFFSET,
    buildMetInfo(blueprint.level, state.metadata.playerGender)
  );
  writeUint32LE(
    entryBytes,
    BOX_POKEMON_IVS_OFFSET,
    applySpeedIv(applyHiddenAbilityFlag(ALL_31_IVS_BITFIELD, abilitySlotKey), trickRoom ? 0 : 31)
  );

  return entryBytes;
}

// Builds the selected Pokemon's full legal move pool for save-aware move editing.
function buildEditableMovePoolForSlot(slot, state, coreData) {
  const mon = coreData.species?.[slot.speciesId];
  if (!mon) {
    return [];
  }

  return buildEditableMovePool(mon, state.metadata, coreData, slot.heldItemId);
}

// Normalizes the edited move list into four-or-fewer stored move ids.
function normalizeEditedMoveIds(moveIds) {
  return (moveIds || [])
    .map(moveId => Number(moveId) || 0)
    .filter(moveId => moveId > 0)
    .slice(0, 4);
}

// Validates one edited move list against the selected Pokemon's legal move pool.
function validateEditedMoveIds(slot, moveIds, state, coreData) {
  if (!slot?.present) {
    throw new Error('Only existing Pokemon can have their moves edited.');
  }

  const mon = resolveEffectiveSpecies(slot.speciesId, slot.heldItemId, coreData)
    || coreData.species?.[slot.speciesId];
  if (!mon) {
    throw new Error(`Unknown species id ${slot.speciesId}.`);
  }

  const normalizedMoveIds = normalizeEditedMoveIds(moveIds);
  if (new Set(normalizedMoveIds).size !== normalizedMoveIds.length) {
    throw new Error('Duplicate moves are not allowed in the edited moveset.');
  }

  const legalMoveIds = new Set(
    buildEditableMovePoolForSlot(slot, state, coreData).map(move => move.id)
  );

  for (const moveId of normalizedMoveIds) {
    if (!legalMoveIds.has(moveId)) {
      throw new Error(`${coreData.moves?.[moveId]?.name || `Move ${moveId}`} is not legal for this Pokemon at its current save settings.`);
    }
  }

  return normalizedMoveIds;
}

// Applies one item-box change to the save's PC item storage and refreshes derived state.
export function applyPcItemChange(state, slotIndex, itemId, quantity, coreData) {
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= PC_ITEM_COUNT) {
    throw new Error(`Unsupported PC item slot ${slotIndex}.`);
  }

  const safeQuantity = Math.min(999, Math.max(0, Number(quantity) || 0));
  const safeItemId = safeQuantity > 0 ? (Number.isInteger(itemId) ? itemId : Number(itemId) || 0) : 0;
  const entryOffset = PC_ITEM_STORAGE_OFFSET + slotIndex * PC_ITEM_SLOT_SIZE;

  writeUint16LE(state.saveBlock1, entryOffset, safeItemId > 0 ? safeItemId : 0);
  writeUint16LE(state.saveBlock1, entryOffset + 2, safeItemId > 0 ? safeQuantity : 0);
  hydrateSaveState(state, coreData);
}

// Applies one held-item change to a selected party slot and refreshes derived state.
export function applyPartyHeldItemChange(state, slotIndex, heldItemId, coreData) {
  const slot = state.partySlots?.[slotIndex];
  if (!slot) {
    throw new Error(`Unsupported party slot ${slotIndex}.`);
  }

  const entryOffset = PARTY_POKEMON_SAVE_BLOCK1_OFFSET + slotIndex * PARTY_POKEMON_SIZE;
  const entryBytes = state.saveBlock1.subarray(entryOffset, entryOffset + PARTY_POKEMON_SIZE);
  writeUint16LE(entryBytes, PARTY_POKEMON_HELD_ITEM_OFFSET, Math.max(0, Number(heldItemId) || 0));
  hydrateSaveState(state, coreData);
}

// Applies one held-item change to a selected box slot and refreshes derived state.
export function applyBoxHeldItemChange(state, boxNumber, slotIndex, heldItemId, coreData) {
  const { storageKey, entryOffset } = getBoxSlotLocation(boxNumber, slotIndex);
  const buffer = getStateBuffer(state, storageKey);
  const entryBytes = buffer.subarray(entryOffset, entryOffset + BOX_POKEMON_SIZE);
  writeUint16LE(entryBytes, BOX_POKEMON_HELD_ITEM_OFFSET, Math.max(0, Number(heldItemId) || 0));
  hydrateSaveState(state, coreData);
}

// Changes only the shiny state of an existing party Pokemon.
export function applyPartyShinyChange(state, slotIndex, shiny, coreData) {
  const slot = state.partySlots?.[slotIndex];
  if (!slot?.present) {
    throw new Error('Only existing Pokemon can have their shiny status edited.');
  }

  const entryOffset = PARTY_POKEMON_SAVE_BLOCK1_OFFSET + slotIndex * PARTY_POKEMON_SIZE;
  const entryBytes = state.saveBlock1.subarray(entryOffset, entryOffset + PARTY_POKEMON_SIZE);
  const personality = buildToggledShinyPersonality(
    readUint32LE(entryBytes, 0x00),
    readUint32LE(entryBytes, 0x04),
    Boolean(shiny)
  );
  writeUint32LE(entryBytes, 0x00, personality);
  hydrateSaveState(state, coreData);
}

// Changes only the shiny state of an existing boxed Pokemon.
export function applyBoxShinyChange(state, boxNumber, slotIndex, shiny, coreData) {
  const slot = state.boxes?.[boxNumber - 1]?.slots?.[slotIndex];
  if (!slot?.present) {
    throw new Error('Only existing Pokemon can have their shiny status edited.');
  }

  const { storageKey, entryOffset } = getBoxSlotLocation(boxNumber, slotIndex);
  const entryBytes = getStateBuffer(state, storageKey).subarray(entryOffset, entryOffset + BOX_POKEMON_SIZE);
  const personality = buildToggledShinyPersonality(
    readUint32LE(entryBytes, 0x00),
    readUint32LE(entryBytes, 0x04),
    Boolean(shiny)
  );
  writeUint32LE(entryBytes, 0x00, personality);
  hydrateSaveState(state, coreData);
}

// Applies one randomized-ability selection to a selected party slot and refreshes derived state.
export function applyPartyAbilityChange(state, slotIndex, abilitySlotKey, coreData) {
  const slot = state.partySlots?.[slotIndex];
  if (!slot?.present) {
    throw new Error('Only existing Pokemon can have their ability edited.');
  }

  const entryOffset = PARTY_POKEMON_SAVE_BLOCK1_OFFSET + slotIndex * PARTY_POKEMON_SIZE;
  const entryBytes = state.saveBlock1.subarray(entryOffset, entryOffset + PARTY_POKEMON_SIZE);
  applyStoredAbilitySelection(entryBytes, PARTY_POKEMON_IVS_OFFSET, slot.trainerId, abilitySlotKey);
  hydrateSaveState(state, coreData);
}

// Applies one randomized-ability selection to a selected box slot and refreshes derived state.
export function applyBoxAbilityChange(state, boxNumber, slotIndex, abilitySlotKey, coreData) {
  const slot = state.boxes?.[boxNumber - 1]?.slots?.[slotIndex];
  if (!slot?.present) {
    throw new Error('Only existing Pokemon can have their ability edited.');
  }

  const { storageKey, entryOffset } = getBoxSlotLocation(boxNumber, slotIndex);
  const entryBytes = getStateBuffer(state, storageKey).subarray(entryOffset, entryOffset + BOX_POKEMON_SIZE);
  applyStoredAbilitySelection(entryBytes, BOX_POKEMON_IVS_OFFSET, slot.trainerId, abilitySlotKey);
  hydrateSaveState(state, coreData);
}

// Applies or removes the Trick Room preset for an existing party Pokemon.
export function applyPartyTrickRoomChange(state, slotIndex, enabled, coreData) {
  const slot = state.partySlots?.[slotIndex];
  if (!slot?.present) {
    throw new Error('Only existing Pokemon can use the Trick Room preset.');
  }
  if (!state.metadata?.hardmode) {
    throw new Error('Trick Room editing is available only for Hardcore saves.');
  }

  const entryOffset = PARTY_POKEMON_SAVE_BLOCK1_OFFSET + slotIndex * PARTY_POKEMON_SIZE;
  const entryBytes = state.saveBlock1.subarray(entryOffset, entryOffset + PARTY_POKEMON_SIZE);
  const mon = resolveEffectiveSpecies(slot.speciesId, slot.heldItemId, coreData)
    || coreData.species?.[slot.speciesId];
  applyStoredTrickRoomSelection(
    entryBytes,
    PARTY_POKEMON_IVS_OFFSET,
    slot.trainerId,
    Boolean(enabled),
    mon,
    slot.level
  );
  hydrateSaveState(state, coreData);
}

// Applies or removes the Trick Room preset for an existing boxed Pokemon.
export function applyBoxTrickRoomChange(state, boxNumber, slotIndex, enabled, coreData) {
  const slot = state.boxes?.[boxNumber - 1]?.slots?.[slotIndex];
  if (!slot?.present) {
    throw new Error('Only existing Pokemon can use the Trick Room preset.');
  }
  if (!state.metadata?.hardmode) {
    throw new Error('Trick Room editing is available only for Hardcore saves.');
  }

  const { storageKey, entryOffset } = getBoxSlotLocation(boxNumber, slotIndex);
  const entryBytes = getStateBuffer(state, storageKey).subarray(entryOffset, entryOffset + BOX_POKEMON_SIZE);
  const mon = resolveEffectiveSpecies(slot.speciesId, slot.heldItemId, coreData)
    || coreData.species?.[slot.speciesId];
  applyStoredTrickRoomSelection(
    entryBytes,
    BOX_POKEMON_IVS_OFFSET,
    slot.trainerId,
    Boolean(enabled),
    mon,
    slot.level
  );
  hydrateSaveState(state, coreData);
}

// Applies one edited move list to a selected party slot and refreshes derived state.
export function applyPartyMoveChange(state, slotIndex, moveIds, coreData) {
  const slot = state.partySlots?.[slotIndex];
  const appliedMoveIds = validateEditedMoveIds(slot, moveIds, state, coreData);
  const entryOffset = PARTY_POKEMON_SAVE_BLOCK1_OFFSET + slotIndex * PARTY_POKEMON_SIZE;
  const entryBytes = state.saveBlock1.subarray(entryOffset, entryOffset + PARTY_POKEMON_SIZE);
  const ppValues = buildStoredMovePpValues(appliedMoveIds, coreData);

  entryBytes.subarray(PARTY_POKEMON_MOVES_OFFSET, PARTY_POKEMON_MOVES_OFFSET + 8).fill(0);
  entryBytes.subarray(PARTY_POKEMON_PP_OFFSET, PARTY_POKEMON_PP_OFFSET + 4).fill(0);
  appliedMoveIds.forEach((moveId, moveIndex) => {
    writeUint16LE(entryBytes, PARTY_POKEMON_MOVES_OFFSET + moveIndex * 2, moveId);
    entryBytes[PARTY_POKEMON_PP_OFFSET + moveIndex] = ppValues[moveIndex];
  });

  hydrateSaveState(state, coreData);
}

// Applies one edited move list to a selected box slot and refreshes derived state.
export function applyBoxMoveChange(state, boxNumber, slotIndex, moveIds, coreData) {
  const slot = state.boxes?.[boxNumber - 1]?.slots?.[slotIndex];
  const appliedMoveIds = validateEditedMoveIds(slot, moveIds, state, coreData);
  const { storageKey, entryOffset } = getBoxSlotLocation(boxNumber, slotIndex);
  const buffer = getStateBuffer(state, storageKey);
  const entryBytes = buffer.subarray(entryOffset, entryOffset + BOX_POKEMON_SIZE);

  entryBytes[BOX_POKEMON_PP_BONUSES_OFFSET] = buildMaxedBoxPpBonuses(appliedMoveIds);
  entryBytes.set(packBoxMoveIds(appliedMoveIds), BOX_POKEMON_MOVES_OFFSET);
  hydrateSaveState(state, coreData);
}

// Applies one species replacement to a selected party slot and refreshes derived state.
export function applyPartySpeciesChange(state, slotIndex, speciesId, coreData, heldItemId = 0, shiny = false, abilitySlotKey = 'primary', trickRoom = false) {
  if (trickRoom && !state.metadata?.hardmode) {
    throw new Error('Trick Room editing is available only for Hardcore saves.');
  }
  const entryBytes = buildPartyEntry(speciesId, slotIndex, state, coreData, heldItemId, shiny, abilitySlotKey, trickRoom);
  const entryOffset = PARTY_POKEMON_SAVE_BLOCK1_OFFSET + slotIndex * PARTY_POKEMON_SIZE;
  state.saveBlock1.set(entryBytes, entryOffset);
  state.saveBlock1[PARTY_COUNT_SAVE_BLOCK1_OFFSET] = Math.max(state.saveBlock1[PARTY_COUNT_SAVE_BLOCK1_OFFSET] || 0, slotIndex + 1);
  hydrateSaveState(state, coreData);
}

// Applies one species replacement to a selected box slot and refreshes derived state.
export function applyBoxSpeciesChange(state, boxNumber, slotIndex, speciesId, coreData, heldItemId = 0, shiny = false, abilitySlotKey = 'primary', trickRoom = false) {
  if (trickRoom && !state.metadata?.hardmode) {
    throw new Error('Trick Room editing is available only for Hardcore saves.');
  }
  const { storageKey, entryOffset } = getBoxSlotLocation(boxNumber, slotIndex);
  const buffer = getStateBuffer(state, storageKey);
  const entryBytes = buildBoxEntry(speciesId, boxNumber, slotIndex, state, coreData, heldItemId, shiny, abilitySlotKey, trickRoom);
  buffer.set(entryBytes, entryOffset);
  hydrateSaveState(state, coreData);
}

// Applies a consecutive box import only after every destination has passed validation.
export function applyBoxSpeciesBatchChange(state, boxNumber, startSlotIndex, speciesIds, coreData, shiny = false) {
  if (!Array.isArray(speciesIds) || speciesIds.length === 0) {
    throw new Error('No favorite Pokemon were provided for import.');
  }
  if (!Number.isInteger(boxNumber) || boxNumber < 1 || boxNumber > BOX_COUNT) {
    throw new Error(`Unsupported box ${boxNumber}.`);
  }
  if (!Number.isInteger(startSlotIndex) || startSlotIndex < 0 || startSlotIndex >= BOX_CAPACITY) {
    throw new Error(`Unsupported box slot ${startSlotIndex}.`);
  }
  if (startSlotIndex + speciesIds.length > BOX_CAPACITY) {
    throw new Error('The selected box slot does not have enough room for all favorite Pokemon.');
  }

  const box = state.boxes?.[boxNumber - 1];
  if (!box) {
    throw new Error(`Unable to find box ${boxNumber}.`);
  }

  const targetSlots = speciesIds.map((_, offset) => box.slots?.[startSlotIndex + offset]);
  if (targetSlots.some(slot => !slot || slot.present)) {
    throw new Error('Import cancelled: every destination box slot must be empty.');
  }

  // Build every entry before writing any buffer so a generation error leaves the save untouched.
  const entries = speciesIds.map((speciesId, offset) => {
    const mon = coreData.species?.[speciesId];
    const entryBytes = buildBoxEntry(
      speciesId,
      boxNumber,
      startSlotIndex + offset,
      state,
      coreData,
      0,
      shiny
    );
    const personality = buildRetargetedNaturePersonality(
      readUint32LE(entryBytes, 0x00),
      state.metadata.trainedId,
      getImportedPokemonNatureId(mon)
    );
    writeUint32LE(entryBytes, 0x00, personality);
    return entryBytes;
  });

  entries.forEach((entryBytes, offset) => {
    const { storageKey, entryOffset } = getBoxSlotLocation(boxNumber, startSlotIndex + offset);
    getStateBuffer(state, storageKey).set(entryBytes, entryOffset);
  });
  hydrateSaveState(state, coreData);
}

// Deletes one party Pokemon and compacts later party entries into the open slot.
export function deletePartyPokemon(state, slotIndex, coreData) {
  const slot = state.partySlots?.[slotIndex];
  if (!slot?.present) {
    throw new Error('Select an existing party Pokemon to delete.');
  }

  const snapshot = {
    kind: 'party',
    partyCount: state.saveBlock1[PARTY_COUNT_SAVE_BLOCK1_OFFSET] || 0,
    entries: state.partySlots.map(existingSlot => new Uint8Array(existingSlot.rawBytes)),
    speciesId: slot.speciesId
  };
  const remainingEntries = state.partySlots
    .filter(existingSlot => existingSlot.present && existingSlot.slotIndex !== slotIndex)
    .map(existingSlot => existingSlot.rawBytes);

  for (let index = 0; index < PARTY_POKEMON_CAPACITY; index += 1) {
    const entryOffset = PARTY_POKEMON_SAVE_BLOCK1_OFFSET + index * PARTY_POKEMON_SIZE;
    const entryBytes = remainingEntries[index] || new Uint8Array(PARTY_POKEMON_SIZE);
    state.saveBlock1.set(entryBytes, entryOffset);
  }
  state.saveBlock1[PARTY_COUNT_SAVE_BLOCK1_OFFSET] = remainingEntries.length;
  hydrateSaveState(state, coreData);
  return snapshot;
}

// Deletes one boxed Pokemon while retaining its exact bytes for a later undo.
export function deleteBoxPokemon(state, boxNumber, slotIndex, coreData) {
  const slot = state.boxes?.[boxNumber - 1]?.slots?.[slotIndex];
  if (!slot?.present) {
    throw new Error('Select an existing box Pokemon to delete.');
  }

  const { storageKey, entryOffset } = getBoxSlotLocation(boxNumber, slotIndex);
  const buffer = getStateBuffer(state, storageKey);
  const snapshot = {
    kind: 'box',
    boxNumber,
    slotIndex,
    rawBytes: new Uint8Array(slot.rawBytes),
    speciesId: slot.speciesId
  };
  buffer.fill(0, entryOffset, entryOffset + BOX_POKEMON_SIZE);
  hydrateSaveState(state, coreData);
  return snapshot;
}

// Restores the most recently deleted party or box Pokemon from its undo snapshot.
export function restoreDeletedPokemon(state, snapshot, coreData) {
  if (!snapshot?.kind) {
    throw new Error('There is no deleted Pokemon to restore.');
  }

  if (snapshot.kind === 'party') {
    if (!Array.isArray(snapshot.entries) || snapshot.entries.length !== PARTY_POKEMON_CAPACITY) {
      throw new Error('The deleted party Pokemon snapshot is invalid.');
    }
    snapshot.entries.forEach((entryBytes, index) => {
      if (!(entryBytes instanceof Uint8Array) || entryBytes.length !== PARTY_POKEMON_SIZE) {
        throw new Error('The deleted party Pokemon snapshot is invalid.');
      }
      const entryOffset = PARTY_POKEMON_SAVE_BLOCK1_OFFSET + index * PARTY_POKEMON_SIZE;
      state.saveBlock1.set(entryBytes, entryOffset);
    });
    state.saveBlock1[PARTY_COUNT_SAVE_BLOCK1_OFFSET] = Math.min(
      PARTY_POKEMON_CAPACITY,
      Math.max(0, Number(snapshot.partyCount) || 0)
    );
    hydrateSaveState(state, coreData);
    return;
  }

  if (snapshot.kind === 'box') {
    if (!(snapshot.rawBytes instanceof Uint8Array) || snapshot.rawBytes.length !== BOX_POKEMON_SIZE) {
      throw new Error('The deleted box Pokemon snapshot is invalid.');
    }
    const { storageKey, entryOffset } = getBoxSlotLocation(snapshot.boxNumber, snapshot.slotIndex);
    getStateBuffer(state, storageKey).set(snapshot.rawBytes, entryOffset);
    hydrateSaveState(state, coreData);
    return;
  }

  throw new Error('Unsupported deleted Pokemon snapshot.');
}

// Builds a downloadable edited save file while preserving untouched sectors and footers.
export function exportEditedSave(state) {
  const outputBytes = new Uint8Array(state.fileBytes);
  scatterSaveBlocks(outputBytes, state);
  return outputBytes;
}

// Derives a safe download name for the edited save file.
export function buildOutputFileName(inputName) {
  if (!inputName) {
    return 'rr-save-edited.sav';
  }

  return inputName.toLowerCase().endsWith('.sav')
    ? `${inputName.slice(0, -4)}.edited.sav`
    : `${inputName}.edited.sav`;
}
