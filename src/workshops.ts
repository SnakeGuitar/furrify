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
      image: '/imagenes/lumbre-canido.jpeg',
      title: 'Cánido de invierno',
      alt: 'Fursuit completo marrón con acentos magenta y azul',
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
      image: '/imagenes/musgo-pata.jpeg',
      title: 'Pata de hielo',
      alt: 'Pata de fursuit blanca con almohadillas azules',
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
      image: '/imagenes/orbita-calico.jpeg',
      title: 'Gato calicó',
      alt: 'Fursuit de gato calicó naranja, negro y blanco',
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
      image: '/imagenes/bruma-rosa.jpeg',
      title: 'Lobo rosa',
      alt: 'Cabeza de fursuit de lobo rosa, blanco y negro',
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
