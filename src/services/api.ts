import { ApiResponse, FoodCategory, MenuItem } from "../constants/types";

export const fetchMenuFromAPI = (): Promise<ApiResponse<MenuItem[]>> => {
  return new Promise((resolve, reject) => {
    // Memanggil API Kuliner Nyata (Bukan Dummy)
    fetch("https://www.themealdb.com/api/json/v1/1/search.php?s=")
      .then((response) => {
        if (response.ok) {
          return response.json();
        } else {
          reject("Gagal mengambil data dari server TheMealDB");
        }
      })
      .then((json) => {
        if (json.meals) {
          const meals = json.meals.slice(0, 12); // Ambil 12 menu

          // Daftar kategori untuk membagi menu secara merata ke tiap Tab
          const categoryList: FoodCategory[] = [
            "food",
            "drink",
            "snack",
            "dessert",
          ];

          const mappedData: MenuItem[] = meals.map(
            (meal: any, index: number) => {
              // Simulasi harga Rp 15.000 - Rp 55.000
              const randomPrice = Math.floor(Math.random() * 40 + 15) * 1000;
              // Membagi otomatis agar tidak ada tab yang kosong di aplikasi
              const assignedCategory =
                categoryList[index % categoryList.length];

              return {
                id: meal.idMeal,
                name: meal.strMeal,
                category: assignedCategory,
                price: randomPrice,
                image: meal.strMealThumb,
              };
            },
          );

          resolve({
            success: true,
            data: mappedData,
            message: "Berhasil mengambil data menu",
          });
        } else {
          reject("Data makanan tidak ditemukan");
        }
      })
      .catch((error) => {
        reject("Terjadi kesalahan jaringan: " + error);
      });
  });
};
