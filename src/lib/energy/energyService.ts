export class EnergyService {
  private readonly energyPerByte: number;

  constructor(energyPerByte: number) {
    this.energyPerByte = energyPerByte;
  }

  calculate(sizeInBytes: number): number {
    return sizeInBytes * this.energyPerByte;
  }
}
