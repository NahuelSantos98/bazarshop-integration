"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { store, useStore } from "@/lib/store";

const DEFAULTS = {
  title: "Vela aromática lavanda",
  description: "Vela artesanal de soja, 200g, aroma lavanda.",
  price: "8500",
  stock: "10",
};

export function CatalogPanel() {
  const items = useStore((s) => s.items);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(DEFAULTS.title);
  const [description, setDescription] = useState(DEFAULTS.description);
  const [price, setPrice] = useState(DEFAULTS.price);
  const [stock, setStock] = useState(DEFAULTS.stock);

  const reset = () => {
    setTitle(DEFAULTS.title);
    setDescription(DEFAULTS.description);
    setPrice(DEFAULTS.price);
    setStock(DEFAULTS.stock);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    store.addItem({
      title,
      description,
      price: Number(price) || 0,
      stock: Number(stock) || 0,
    });
    reset();
    setOpen(false);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Catálogo</CardTitle>
          <CardDescription>
            Productos que tiene el bazar para vender. Persiste en localStorage.
          </CardDescription>
        </div>
        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleTrigger asChild>
            <Button size="sm" variant={open ? "ghost" : "default"}>
              {open ? <X /> : <Plus />}
              {open ? "Cancelar" : "Nuevo item"}
            </Button>
          </CollapsibleTrigger>
        </Collapsible>
      </CardHeader>

      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleContent>
          <CardContent className="border-t bg-muted/30 pt-6">
            <form onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="title">Título</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Vela aromática lavanda"
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Vela artesanal de soja, 200g, aroma lavanda."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Precio (ARS)</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="100"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="8500"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stock">Stock</Label>
                <Input
                  id="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  placeholder="10"
                />
              </div>
              <div className="md:col-span-2 flex gap-2 justify-end">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">Guardar</Button>
              </div>
            </form>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>

      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            Todavía no hay items. Creá el primero con "Nuevo item".
          </p>
        ) : (
          <div className="divide-y rounded-md border">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-4 p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium leading-none">{item.title}</p>
                    <Badge variant={item.stock > 0 ? "secondary" : "outline"}>
                      stock {item.stock}
                    </Badge>
                  </div>
                  {item.description && (
                    <p className="text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  )}
                  <p className="text-sm font-medium">
                    ${item.price.toLocaleString("es-AR")}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => store.deleteItem(item.id)}
                  aria-label="Eliminar item"
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
