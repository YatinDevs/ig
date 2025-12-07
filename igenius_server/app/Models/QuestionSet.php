<?php
// app/Models/QuestionSet.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Casts\Attribute;

class QuestionSet extends Model
{
    protected $fillable = [
        'week_id', 
        'question_type_id', 
        'name', 
        'set_number', 
        'total_questions', 
        'time_limit', 
        'difficulty', 
        'is_active'
    ];
    
    public function week(): BelongsTo
    {
        return $this->belongsTo(Week::class);
    }
    
    public function questionType(): BelongsTo
    {
        return $this->belongsTo(QuestionType::class);
    }
    
    public function questions(): HasMany
    {
        return $this->hasMany(Question::class)->orderBy('question_number');
    }
    
    // Accessor for the level through week
    protected function level(): Attribute
    {
        return Attribute::make(
            get: fn() => $this->week->level
        );
    }
    
    // Get full path info
    public function getFullPathAttribute(): string
    {
        return "{$this->level->name} → Week {$this->week->week_number} → {$this->questionType->name} → {$this->name}";
    }
    
    // Check if set belongs to specific level
    public function belongsToLevel($levelSlug): bool
    {
        return $this->week->level->slug === $levelSlug;
    }
}