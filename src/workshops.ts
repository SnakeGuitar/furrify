export type Category = 'Cabezas' | 'Accesorios' | 'Fursuits'
export type Workshop = {
  id: string
  name: string
  city: string
  country: string
  category: Category
  tags: string[]
  available: boolean
  description: string
  work: { image: string; alt: string; title: string } | null
}
type Entry = Omit<Workshop, 'work'> & {
  published: boolean
  work: NonNullable<Workshop['work']> & { published: boolean }
}

const entries: Entry[] = [
  {
    id: 'lumbre',
    name: 'Estudio Lumbre',
    city: 'Guadalajara',
    country: 'México',
    category: 'Fursuits',
    tags: ['Toony', 'Trajes completos'],
    available: true,
    published: true,
    description:
      'Personajes de colores cálidos, mejillas redondas y expresiones que se leen desde el otro lado de una convención.',
    work: {
      published: true,
      image: '/talleres/lumbre.webp',
      title: 'Zorro de otoño',
      alt: 'Fursuit de zorro en tonos ámbar y crema',
    },
  },
  {
    id: 'musgo',
    name: 'Atelier Musgo',
    city: 'Valencia',
    country: 'España',
    category: 'Accesorios',
    tags: ['Patas', 'Colas'],
    available: true,
    published: true,
    description:
      'Patas acolchadas y colas hechas a mano. El taller combina pelo de distintos largos con almohadillas de tela suave.',
    work: {
      published: true,
      image: '/talleres/musgo.webp',
      title: 'Patas de bosque',
      alt: 'Par de patas de fursuit en verde salvia y crema',
    },
  },
  {
    id: 'orbita',
    name: 'Órbita Studio',
    city: 'Buenos Aires',
    country: 'Argentina',
    category: 'Fursuits',
    tags: ['Parciales', 'Felinos'],
    available: false,
    published: true,
    description:
      'Parciales felinos con paletas violetas, orejas grandes y siluetas inspiradas en personajes de animación.',
    work: {
      published: true,
      image: '/talleres/orbita.webp',
      title: 'Felino lunar',
      alt: 'Personaje felino de fursuit en tonos lila y violeta',
    },
  },
  {
    id: 'bruma',
    name: 'Taller Bruma',
    city: 'Ciudad de México',
    country: 'México',
    category: 'Cabezas',
    tags: ['Toony', 'Caninos'],
    available: true,
    published: true,
    description: 'Cabezas de fursuit con miradas expresivas, orejas móviles y acabados hechos a mano.',
    work: {
      published: true,
      image: '/talleres/bruma.webp',
      title: 'Lobo de niebla',
      alt: 'Cabeza de fursuit canino con pelaje turquesa y marfil',
    },
  },
]

export function publishedWorkshops(source: readonly Entry[] = entries): Workshop[] {
  return source
    .filter((entry) => entry.published)
    .map(({ published: _published, work, ...workshop }) => ({
      ...workshop,
      work: work.published ? { image: work.image, alt: work.alt, title: work.title } : null,
    }))
}
const fold = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es').trim()
export function filterWorkshops(
  workshops: Workshop[],
  category: string,
  search: string,
  available: boolean,
) {
  return workshops.filter(
    (w) =>
      (category === 'Todos' || category === w.category) &&
      (!available || w.available) &&
      fold([w.name, w.city, w.country, w.category, ...w.tags].join(' ')).includes(fold(search)),
  )
}
