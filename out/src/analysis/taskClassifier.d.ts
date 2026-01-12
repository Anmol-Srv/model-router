/**
 * Task Classifier Module
 *
 * Classifies coding tasks based on keyword and pattern matching
 * in the user prompt text.
 */
import { TaskType, TaskClassification } from '../types';
/**
 * Classify a task based on the prompt text.
 */
export declare function classifyTask(promptText: string): TaskClassification;
/**
 * Get keywords for a specific task type.
 */
export declare function getTaskKeywords(taskType: TaskType): string[];
/**
 * Get all supported task types.
 */
export declare function getSupportedTaskTypes(): TaskType[];
//# sourceMappingURL=taskClassifier.d.ts.map