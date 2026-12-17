<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Menu;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;

class MenuController extends Controller
{
    // 1. Menampilkan seluruh menu
    public function index()
    {
        $menus = Menu::with('category')->get();

        return response()->json([
            'success' => true,
            'message' => 'Data menu berhasil diambil.',
            'data' => $menus
        ], 200);
    }

    // 2. Menambahkan menu baru
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'category_id' => 'required|exists:categories,id',
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
            'label' => 'nullable|string|max:255',
            'status' => 'required|in:active,habis',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal.',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $validator->validated();

        // Menyimpan gambar ke storage Laravel
        if ($request->hasFile('image')) {
            $data['image'] = $request->file('image')
                ->store('menus', 'public');
        }

        $menu = Menu::create($data);

        return response()->json([
            'success' => true,
            'message' => 'Menu berhasil ditambahkan.',
            'data' => $menu->load('category')
        ], 201);
    }

    // 3. Menampilkan detail satu menu
    public function show(string $id)
    {
        $menu = Menu::with('category')->find($id);

        if (!$menu) {
            return response()->json([
                'success' => false,
                'message' => 'Menu tidak ditemukan.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $menu
        ], 200);
    }

    // 4. Mengubah data menu
    public function update(Request $request, string $id)
    {
        $menu = Menu::find($id);

        if (!$menu) {
            return response()->json([
                'success' => false,
                'message' => 'Menu tidak ditemukan.'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'category_id' => 'sometimes|required|exists:categories,id',
            'name' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'sometimes|required|numeric|min:0',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
            'label' => 'nullable|string|max:255',
            'status' => 'sometimes|required|in:active,habis',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal.',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $validator->validated();

        // Mengganti gambar jika ada file gambar baru
        if ($request->hasFile('image')) {
            if ($menu->image && Storage::disk('public')->exists($menu->image)) {
                Storage::disk('public')->delete($menu->image);
            }

            $data['image'] = $request->file('image')
                ->store('menus', 'public');
        }

        $menu->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Menu berhasil diperbarui.',
            'data' => $menu->fresh()->load('category')
        ], 200);
    }

    // 5. Menghapus menu
    public function destroy(string $id)
    {
        $menu = Menu::find($id);

        if (!$menu) {
            return response()->json([
                'success' => false,
                'message' => 'Menu tidak ditemukan.'
            ], 404);
        }

        // Menghapus file gambar jika tersimpan di storage Laravel
        if ($menu->image && Storage::disk('public')->exists($menu->image)) {
            Storage::disk('public')->delete($menu->image);
        }

        $menu->delete();

        return response()->json([
            'success' => true,
            'message' => 'Menu berhasil dihapus.'
        ], 200);
    }
}
