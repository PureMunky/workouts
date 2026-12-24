import React from './react.js';
// The original seeded randomizer. Used for days that no plan covers.
// Workout activities with metadata
export const activities = {
    run: {
        name: 'Run',
        icon: '🏃',
        easy: false,
        type: 'cardio',
        intensity: 'high',
        muscleGroups: ['legs', 'cardio']
    },
    swim: {
        name: 'Swim',
        icon: '🏊',
        easy: false,
        seasonal: true,
        type: 'cardio',
        intensity: 'high',
        muscleGroups: ['fullbody', 'cardio']
    },
    weights: {
        name: 'Lift Weights',
        icon: '🏋️',
        easy: false,
        type: 'strength',
        intensity: 'high',
        muscleGroups: ['fullbody', 'strength']
    },
    bag: {
        name: 'Punching Bag',
        icon: '🥊',
        easy: false,
        type: 'cardio',
        intensity: 'high',
        muscleGroups: ['arms', 'cardio']
    },
    yoga: {
        name: 'Yoga',
        icon: '🧘',
        easy: true,
        type: 'recovery',
        intensity: 'low',
        muscleGroups: ['flexibility']
    },
    tabletennis: {
        name: 'Table Tennis',
        icon: '🏓',
        easy: true,
        type: 'cardio',
        intensity: 'low',
        muscleGroups: ['arms', 'cardio']
    }
};
// Simple seeded random number generator
function seededRandom(seed) {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
}
// Generate a seed from a date
function dateSeed(date) {
    return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}
// Check if it's summer (June, July, August)
function isSummer(date) {
    const month = date.getMonth();
    return month >= 5 && month <= 7;
}
// Get available activities for a given date
function getAvailableActivities(date) {
    const summer = isSummer(date);
    return Object.entries(activities).filter(([key, activity]) => {
        if (activity.seasonal) {
            return summer;
        }
        return true;
    });
}
// Check if activity is suitable after previous day's workout
function isActivitySuitable(activityKey, activity, previousWorkout) {
    if (!previousWorkout || previousWorkout.length === 0)
        return true;
    const prevPrimary = previousWorkout[0];
    if (activity.type === 'strength' && activity.intensity === 'high' &&
        prevPrimary.type === 'strength' && prevPrimary.intensity === 'high') {
        return false;
    }
    if (activityKey === prevPrimary.key) {
        return false;
    }
    if (activityKey === 'run' && prevPrimary.key === 'run') {
        return false;
    }
    return true;
}
// Generate workout for a specific date with best practices
export function generateWorkout(date, previousWorkout = null) {
    const availableActivities = getAvailableActivities(date);
    const seed = dateSeed(date);
    const rand1 = seededRandom(seed);
    const rand2 = seededRandom(seed + 1);
    const rand3 = seededRandom(seed + 2);
    let suitableActivities = availableActivities.filter(([key, activity]) => isActivitySuitable(key, activity, previousWorkout));
    if (suitableActivities.length === 0) {
        suitableActivities = availableActivities;
    }
    const dayOfWeek = date.getDay();
    if (dayOfWeek === 0) {
        const recoveryActivities = suitableActivities.filter(([key, act]) => act.intensity === 'low');
        if (recoveryActivities.length > 0) {
            suitableActivities = recoveryActivities;
        }
    }
    const primaryIndex = Math.floor(rand1 * suitableActivities.length);
    const [primaryKey, primaryActivity] = suitableActivities[primaryIndex];
    const selectedActivities = [{ key: primaryKey, ...primaryActivity }];
    const secondaryChance = primaryActivity.intensity === 'high' ? 0.6 : 0.4;
    const addSecondary = rand3 > secondaryChance;
    if (addSecondary) {
        let secondaryOptions;
        if (primaryActivity.intensity === 'high') {
            secondaryOptions = availableActivities.filter(([key, act]) => act.intensity === 'low' && key !== primaryKey);
        }
        else {
            secondaryOptions = availableActivities.filter(([key, act]) => act.intensity === 'low' && key !== primaryKey);
        }
        if (secondaryOptions.length > 0) {
            const secondaryIndex = Math.floor(rand2 * secondaryOptions.length);
            const [secondaryKey, secondaryActivity] = secondaryOptions[secondaryIndex];
            selectedActivities.push({ key: secondaryKey, ...secondaryActivity });
        }
    }
    return selectedActivities;
}
