package com.example.habitstep.data.dao

import androidx.room.*
import com.example.habitstep.data.DailyStep
import kotlinx.coroutines.flow.Flow

@Dao
interface DailyStepDao {

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(step: DailyStep)
}
