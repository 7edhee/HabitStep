package com.example.habitstep.data.dao

import androidx.room.*
import com.example.habitstep.data.Workout
import kotlinx.coroutines.flow.Flow

@Dao
interface WorkoutDao {

    @Query("SELECT * FROM workouts ORDER BY timestamp DESC")
    fun observeWorkouts(): Flow<List<Workout>>

    @Insert
    suspend fun insert(workout: Workout): Long

    @Delete
    suspend fun delete(workout: Workout)
}
