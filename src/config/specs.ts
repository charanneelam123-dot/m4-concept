/**
 * 2025 BMW M4 Competition xDrive Coupé, US market.
 * Source: BMW Group press release "The new 2025 BMW M4 Coupe and M4 Convertible"
 * https://newsroom.bmwgroup.com/americas/the-new-2025-bmw-m4-coupe-and-m4-convertible
 */
export const SPEC_SOURCE = {
  model: '2025 M4 Competition xDrive Coupé (US)',
  name: 'BMW Group US press release',
  url: 'https://newsroom.bmwgroup.com/americas/the-new-2025-bmw-m4-coupe-and-m4-convertible',
}

export const SPECS = {
  hp: 523,
  torque: 479, // lb-ft
  zeroSixty: 3.4, // s
  topSpeed: 155, // mph, electronically limited
  topSpeedPack: 180, // mph with M Driver's Package
  engine: '3.0-litre M TwinPower Turbo inline-six',
  transmission: '8-speed M Steptronic',
  drivetrain: 'M xDrive all-wheel drive',
}

const MY22 = 'https://newsroom.bmwgroup.com/americas/the-new-bmw-m4-competition-convertible-with-m-xdrive'

/** The full technical data. Rows marked "MY2022" are only stated in BMW's 2022 US releases for the same car. */
export const SPEC_SHEET: { group: string; rows: { label: string; us: string; metric?: string }[] }[] = [
  { group: 'Engine', rows: [
    { label: 'Type', us: 'S58 inline-six, M TwinPower Turbo, two mono-scroll turbochargers' },
    { label: 'Displacement', us: '2,993 cc' },
    { label: 'Bore × stroke', us: '84.0 × 90.0 mm' },
    { label: 'Compression ratio', us: '9.3 : 1' },
    { label: 'Power', us: '523 hp at 6,250 rpm' },
    { label: 'Torque', us: '479 lb-ft at 2,750–5,730 rpm', metric: '649 Nm at 2,750–5,730 rpm' },
    { label: 'Redline (MY2022)', us: '7,200 rpm' },
  ] },
  { group: 'Drivetrain', rows: [
    { label: 'Transmission', us: '8-speed M Steptronic with Drivelogic' },
    { label: 'Ratios', us: '5.00 / 3.20 / 2.14 / 1.72 / 1.31 / 1.00 / 0.82 / 0.64' },
    { label: 'Reverse / final drive', us: '3.48 / 3.15' },
    { label: 'Drive', us: 'M xDrive with Active M Differential' },
    { label: 'Modes (MY2022)', us: '4WD, 4WD Sport, 2WD with DSC off' },
  ] },
  { group: 'Performance', rows: [
    { label: '0–60 mph', us: '3.4 s' },
    { label: 'Top speed', us: '155 mph, limited', metric: '250 km/h, limited' },
    { label: "With M Driver's Package", us: '180 mph', metric: '290 km/h' },
  ] },
  { group: 'Dimensions', rows: [
    { label: 'Length', us: '189.1 in', metric: '4,803 mm' },
    { label: 'Width, without mirrors', us: '74.3 in', metric: '1,887 mm' },
    { label: 'Height', us: '54.9 in', metric: '1,394 mm' },
    { label: 'Wheelbase', us: '112.5 in', metric: '2,858 mm' },
    { label: 'Track, front / rear', us: '63.7 / 63.2 in', metric: '1,618 / 1,605 mm' },
    { label: 'Ground clearance', us: '4.8 in', metric: '122 mm' },
    { label: 'Turning circle', us: '41.3 ft', metric: '12.6 m' },
  ] },
  { group: 'Weights and capacities', rows: [
    { label: 'Curb weight', us: '3,979 lb', metric: '1,805 kg' },
    { label: 'Gross vehicle weight', us: '4,861 lb', metric: '2,205 kg' },
    { label: 'Luggage', us: '15.5 cu ft', metric: '439 L' },
    { label: 'Fuel tank (MY2022)', us: '15.6 gal', metric: '59 L' },
  ] },
  { group: 'Wheels, tires and brakes', rows: [
    { label: 'Wheels, front / rear', us: '9.5J × 19 / 10.5J × 20 M forged' },
    { label: 'Tires, front', us: '275/35 ZR19' },
    { label: 'Tires, rear', us: '285/30 ZR20' },
    { label: 'Brakes', us: 'M Compound, six-piston front, single-piston rear' },
    { label: 'Discs, front / rear (MY2022)', us: '380 / 370 mm' },
  ] },
]

export const SPEC_SHEET_SOURCES = [
  { name: 'BMW Group US: the new 2025 M4 Coupe', url: SPEC_SOURCE.url },
  { name: 'BMW Group US: M4 Competition Convertible with M xDrive (MY2022)', url: MY22 },
]
