import { Image, Pressable, Text, View } from "react-native";
import { getStyles } from "../constants/styles";
import { formatRupiah } from "../constants/utils";

export default function MenuCard({ item, onAdd, isDarkMode }: any) {
  const styles = getStyles(isDarkMode);

  return (
    <View style={styles.cardContainer}>
      <Image
        source={{ uri: item.image }}
        style={styles.cardImage}
        resizeMode="cover"
      />
      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.name}
          </Text>
        </View>
        <Text style={styles.cardDescription}>
          {item.category.toUpperCase()}
        </Text>
        <View style={styles.cardFooter}>
          <Text style={styles.cardPrice}>{formatRupiah(item.price)}</Text>
          <Pressable style={styles.addButton} onPress={() => onAdd(item)}>
            <Text style={styles.addButtonText}>Tambah</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
