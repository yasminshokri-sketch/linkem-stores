import type { ReactElement } from 'react';
import { FlatList, useWindowDimensions, View } from 'react-native';
import type { ProductSummary } from '../api/types';
import { space } from '../theme';
import { ProductCard } from './ui';

type Cell = ProductSummary | { id: number; filler: true };

/** Responsive two-to-four column product grid (phones and iPad). */
export function ProductGrid({ data, header, empty }: { data: ProductSummary[]; header?: ReactElement; empty?: ReactElement }) {
  const { width } = useWindowDimensions();
  const cols = width >= 1000 ? 4 : width >= 700 ? 3 : 2;
  const rem = data.length % cols;
  // Fillers keep the last row's cards the same width as the rest.
  const cells: Cell[] = rem ? [...data, ...Array.from({ length: cols - rem }, (_, i) => ({ id: -1 - i, filler: true as const }))] : data;
  return (
    <FlatList
      key={cols}
      data={cells}
      numColumns={cols}
      keyExtractor={(p) => String(p.id)}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      columnWrapperStyle={{ gap: space(3), paddingHorizontal: space(4) }}
      contentContainerStyle={{ gap: space(3), paddingBottom: space(10) }}
      initialNumToRender={8}
      windowSize={7}
      renderItem={({ item }) => ('filler' in item ? <View style={{ flex: 1 }} /> : <ProductCard product={item} />)}
    />
  );
}
