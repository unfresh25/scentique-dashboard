"use client"

import { useState } from "react"
import { PackageCheck } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface MaterialRequirement {
  name: string
  amount: string
}

interface CalculationResult {
  materials: MaterialRequirement[]
  totalCost: string
  unitCost: string
}

const materialData = {
  "30ml": { esencia: { min: 11, max: 13 }, fijador: 0.18, alcohol: { min: 12.5, max: 14.1 } },
  "50ml": { esencia: { min: 23, max: 25 }, fijador: 0.27, alcohol: { min: 17.1, max: 19.5 } },
  "100ml": { esencia: { min: 38, max: 40 }, fijador: 0.5, alcohol: { min: 43.8, max: 45.4 } }
}

const costData = {
  "commercial": {
    "30ml": { esencia: 4000, envase: 2500, sticker: 185, alcohol: 170, fijador: 50, total: 6905 },
    "50ml": { esencia: 8000, envase: 5500, sticker: 185, alcohol: 250, fijador: 70, total: 14005 },
    "100ml": { esencia: 12000, envase: 7500, sticker: 185, alcohol: 600, fijador: 100, total: 20385 }
  },
  "designer": {
    "30ml": { esencia: 4700, envase: 2800, sticker: 185, alcohol: 170, fijador: 50, total: 7905 },
    "50ml": { esencia: 9000, envase: 6500, sticker: 185, alcohol: 250, fijador: 70, total: 16005 },
    "100ml": { esencia: 14500, envase: 8500, sticker: 185, alcohol: 600, fijador: 100, total: 23885 }
  },
  "arabic": {
    "30ml": { esencia: 4700, envase: 4500, sticker: 185, alcohol: 170, fijador: 50, total: 9605 },
    "50ml": { esencia: 9000, envase: 7500, sticker: 185, alcohol: 250, fijador: 70, total: 17005 },
    "100ml": { esencia: 14500, envase: 9500, sticker: 185, alcohol: 600, fijador: 100, total: 24885 }
  },
  "niche": {
    "30ml": { esencia: 5000, envase: 3000, sticker: 185, alcohol: 170, fijador: 50, total: 8405 },
    "50ml": { esencia: 10000, envase: 6500, sticker: 185, alcohol: 250, fijador: 70, total: 17005 },
    "100ml": { esencia: 16000, envase: 7500, sticker: 185, alcohol: 600, fijador: 100, total: 24385 }
  }
}

export default function ProductionCalculator() {
  const [perfumeType, setPerfumeType] = useState("")
  const [size, setSize] = useState("")
  const [quantity, setQuantity] = useState("")
  const [calculation, setCalculation] = useState<CalculationResult | null>(null)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const handleCalculate = () => {
    if (perfumeType && size && quantity) {
      const qty = parseInt(quantity)
      const materials = materialData[size as keyof typeof materialData]
      const costs = costData[perfumeType as keyof typeof costData][size as keyof typeof costData.commercial]
      
      const totalEsencia = typeof materials.esencia === 'object' 
        ? ((materials.esencia.min + materials.esencia.max) / 2) * qty
        : materials.esencia * qty
      
      const totalAlcohol = typeof materials.alcohol === 'object'
        ? ((materials.alcohol.min + materials.alcohol.max) / 2) * qty
        : materials.alcohol * qty
      
      const totalFijador = materials.fijador * qty
      
      const totalCost = costs.total * qty
      const unitCost = costs.total

      setCalculation({
        materials: [
          { name: "Esencia", amount: `${totalEsencia.toFixed(1)} g` },
          { name: "Alcohol", amount: `${totalAlcohol.toFixed(1)} g` },
          { name: "Fijador", amount: `${totalFijador.toFixed(2)} g` },
          { name: "Frascos", amount: `${qty} pcs` },
          { name: "Stickers", amount: `${qty} pcs` },
        ],
        totalCost: formatCurrency(totalCost),
        unitCost: formatCurrency(unitCost)
      })
    }
  }

  const resetCalculation = () => {
    setPerfumeType("")
    setSize("")
    setQuantity("")
    setCalculation(null)
  }

  return (
    <Card className="border-gray-200 bg-white">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">Calculadora de Producción</CardTitle>
        <p className="text-sm text-gray-600">
          Calcula automáticamente los materiales necesarios para producir perfumes
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Tipo de Perfume</label>
              <Select value={perfumeType} onValueChange={setPerfumeType}>
                <SelectTrigger className="border-gray-200">
                  <SelectValue placeholder="Seleccionar tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="commercial">Comercial</SelectItem>
                  <SelectItem value="designer">Diseñador</SelectItem>
                  <SelectItem value="arabic">Árabe</SelectItem>
                  <SelectItem value="niche">Nicho</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Tamaño</label>
              <Select value={size} onValueChange={setSize}>
                <SelectTrigger className="border-gray-200">
                  <SelectValue placeholder="Seleccionar tamaño" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30ml">30ml</SelectItem>
                  <SelectItem value="50ml">50ml</SelectItem>
                  <SelectItem value="100ml">100ml</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Cantidad a Producir</label>
              <Input 
                type="number" 
                placeholder="Ej: 50" 
                className="border-gray-200" 
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                min="1"
              />
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={handleCalculate}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
                disabled={!perfumeType || !size || !quantity}
              >
                <PackageCheck className="mr-2 h-4 w-4" />
                Calcular Materiales
              </Button>
              {calculation && (
                <Button 
                  onClick={resetCalculation}
                  variant="outline"
                  className="border-gray-200"
                >
                  Limpiar
                </Button>
              )}
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-3">Materiales Requeridos</h4>
            <div className="space-y-2 text-sm">
              {calculation ? (
                <>
                  {calculation.materials.map((material, index) => (
                    <div key={index} className="flex justify-between">
                      <span className="text-gray-600">{material.name}:</span>
                      <span className="font-medium">{material.amount}</span>
                    </div>
                  ))}
                  <hr className="my-3 border-gray-300" />
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Costo por Unidad:</span>
                    <span className="font-medium">{calculation.unitCost}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-base">
                    <span>Costo Total:</span>
                    <span className="text-blue-600">{calculation.totalCost}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Esencia</span>
                    <span className="font-medium">-- g</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Alcohol</span>
                    <span className="font-medium">-- g</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Fijador</span>
                    <span className="font-medium">-- g</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Frascos</span>
                    <span className="font-medium">-- pcs</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Stickers</span>
                    <span className="font-medium">-- pcs</span>
                  </div>
                  <hr className="my-3 border-gray-300" />
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Costo por Unidad</span>
                    <span className="font-medium">$--</span>
                  </div>
                  <div className="flex justify-between font-semibold text-base">
                    <span>Costo Total</span>
                    <span>$--</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}