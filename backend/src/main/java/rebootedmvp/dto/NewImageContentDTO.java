package rebootedmvp.dto;

import rebootedmvp.Content.ContentType;

public class NewImageContentDTO extends NewContentDTO {

    private String imageUrl;

    public NewImageContentDTO() {
    }

    public NewImageContentDTO(String title, String body, Long moduleId, String URL) {
        super(ContentType.Image, title, body, moduleId);
        this.imageUrl = URL;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String URL) {
        this.imageUrl = URL;
    }
}
