<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * [MODUL 5 - AUTH] Validasi data register.
 * Perhatikan: TIDAK ada field "role". Kalaupun client mengirim "role",
 * nilainya akan diabaikan karena kita hanya memakai $request->validated().
 */
class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'], // wajib kirim password_confirmation
        ];
    }
}
