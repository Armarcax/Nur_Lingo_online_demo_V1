/**
 * Verified legacy browser-storage keys.
 *
 * Do not rename or remove these constants: existing users may have data under
 * these exact names. Large user recordings are intentionally not included in
 * the progress snapshot.
 */
export const LEGACY_PROGRESS_KEYS = {
  lessonSession: "nur_lesson_session_v1",
  lessonMistakes: "nur_lesson_mistakes_v1",
  lessonAttempts: "nur_lesson_attempts_v1",
  rewards: "nur_lingo_seeds_v4",
  dailyXp: "nur_daily_xp",
  dailyXpDate: "nur_daily_xp_date",
  dailyQuests: "nur_daily_quests",
  grammarStudied: "nur-grammar-studied-v1",
  adaptiveMastery: "nur_mastery",
  curriculumProgress: "nurlingo_lesson_progress",
  curriculumView: "nurlingo_curriculum_view",
  curriculumFavorites: "nurlingo_curriculum_favorites",
  curriculumExpanded: "nurlingo_curriculum_expanded",
  personalDictionary: "nurlingo_user_dictionary",
  personalDictionaryManifest: "nurlingo_user_manifest",
  personalDictionaryBackup: "nurlingo_dictionary_backup",
  personalDictionaryFavorites: "nurlingo_user_favorites",
  dictionaryHistory: "nurlingo_dictionary_history",
  dictionaryFavorites: "nurlingo_favorite_words",
  dictionaryViewPreferences: "nurlingo_view_preferences",
  selectedVoice: "nurlingo_selected_voice",
  languagePreference: "nur_language_preference",
  languageConfig: "nur_lang_config",
  legacyLanguageConfig: "nur_language_config",
  legacyNativeLanguage: "nur_source_lang",
  legacyLearningLanguage: "nur_target_lang",
  legacyLanguagePair: "nur_lang_pair",
  dailyGoalPreference: "nurlingo_daily_goal",
  onboardingComplete: "nurlingo_onboarding_complete",
  learningMode: "nur_learning_mode",
} as const;

export type LegacyProgressStore = keyof typeof LEGACY_PROGRESS_KEYS;

/**
 * Explicitly excluded:
 * - userAudioRecordings: potentially large base64 blobs; requires separate,
 *   user-initiated export/backup and must not be silently uploaded.
 * - nur_device_id: device identifier is not an account identity credential.
 */
export const EXCLUDED_LEGACY_STORAGE_KEYS = [
  "userAudioRecordings",
  "nur_device_id",
] as const;
