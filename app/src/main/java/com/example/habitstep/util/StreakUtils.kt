package com.example.habitstep.util

import com.example.habitstep.data.HabitCompletion

object StreakUtils {

    fun currentStreak(completions: List<HabitCompletion>, habitId: Long): Int {
        val dates = completions
            .filter { it.habitId == habitId && it.completed }
            .map { java.time.LocalDate.parse(it.dateKey) }
            .toSet()

        var day = java.time.LocalDate.now()
        if (day !in dates) day = day.minusDays(1)

        var streak = 0
        while (day in dates) {
            streak++
            day = day.minusDays(1)
        }
        return streak
    }

    fun bestStreak(completions: List<HabitCompletion>, habitId: Long): Int {
        val dates = completions
            .filter { it.habitId == habitId && it.completed }
            .map { java.time.LocalDate.parse(it.dateKey) }
            .toSortedSet()

        var best = 0
        var run = 0
        var previous: java.time.LocalDate? = null
        for (date in dates) {
            run = if (previous != null && previous.toEpochDay() + 1 == date.toEpochDay()) run + 1 else 1
            if (run > best) best = run
            previous = date
        }
        return best
    }
}
