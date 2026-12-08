
import { useContext } from "react";
import { PrinterContext } from "@/providers/PrinterProvider";

export const usePrinter = () => {
    const context = useContext(PrinterContext);

    if (!context) {
        throw new Error(
            "usePrinter debe utilizarse dentro de PrinterProvider"
        );
    }

    return context;
};
