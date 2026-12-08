
import { useContext } from "react";
import { ScaleContext } from "@/providers/ScaleProvider";

export const useScale = () => {
    const context = useContext(ScaleContext);

    if (!context) {
        throw new Error(
            "useScale debe utilizarse dentro de ScaleProvider"
        );
    }

    return context;
};
