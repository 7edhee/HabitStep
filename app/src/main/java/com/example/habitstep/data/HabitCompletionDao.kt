package com.example.habitstep.data.dao

import androidx.room.*
import com.example.habitstep.data.HabitCompletion
import kotlinx.coroutines.flow.Flow

@Dao
interface HabitCompletionDao {

    @Query("SELECT * FROM habit_completions ORDER BY habitId ASC, timestamp DESC")
    fun observeAll(): Flow<List<HabitCompletion>>

    @Insert
    suspend fun insert(completion: HabitCompletion)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(completion: HabitCompletion)

    @Query("DELETE FROM habit_completions WHERE habitId = :habitId AND dateKey = :dateKey")
    suspend fun deleteForDate(habitId: Long, dateKey: String)

    @Query("SELECT COUNT(*) FROM habit_completions WHERE habitId = :habitId AND dateKey = :dateKey")
    suspend fun countCompletion(habitId: Long, dateKey: String): Int
}
